#!/usr/bin/env node
// Builds a feature user guide (.docx) from a JSON spec.
//
//   NODE_PATH=<folder with node_modules/docx> node build-guide.js <spec.json> <output.docx>
//
// The spec format is documented by assets/guide-spec.example.json. Text fields accept **bold** and
// `code` spans. Figure paths are resolved against spec.shotsDir, then against the spec's folder.

const fs = require('fs');
const path = require('path');

let docx;
try {
  docx = require('docx');
} catch {
  console.error('The "docx" package was not found. In a scratch folder run "npm init -y && npm install docx",');
  console.error('then run this script with NODE_PATH pointing at that folder\'s node_modules.');
  process.exit(1);
}

const {
  Document, Packer, Paragraph, TextRun, ImageRun, HeadingLevel, AlignmentType, LevelFormat,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle, PageBreak, Footer, PageNumber,
  TableOfContents,
} = docx;

const [specPath, outPath] = process.argv.slice(2);
if (!specPath || !outPath) {
  console.error('usage: node build-guide.js <spec.json> <output.docx>');
  process.exit(1);
}

const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const specDir = path.dirname(path.resolve(specPath));
const shotsDir = spec.shotsDir ? path.resolve(specDir, spec.shotsDir) : specDir;

const theme = Object.assign({ font: 'Arial', accent: '1F6F8B', heading: '1F3864', pageSize: 'A4' }, spec.theme || {});
const PAGE = theme.pageSize === 'Letter'
  ? { width: 12240, height: 15840 }
  : { width: 11906, height: 16838 };
const MARGIN_X = 1440;
const CONTENT_DXA = PAGE.width - MARGIN_X * 2;
const MAX_IMAGE_W = Math.round((CONTENT_DXA / 1440) * 96) - 4;
const MAX_IMAGE_H = 760;

// ---------------------------------------------------------------- inline text
function runs(text) {
  return String(text ?? '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part) => {
    if (part.startsWith('**')) return new TextRun({ text: part.slice(2, -2), bold: true });
    if (part.startsWith('`')) return new TextRun({ text: part.slice(1, -1), font: 'Consolas', size: 20, color: '7A2E0E' });
    return new TextRun(part);
  });
}

// ---------------------------------------------------------------- blocks
let listInstance = 0;
let figureNumber = 0;

const BORDER = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
const BORDERS = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER };

function imageSize(file) {
  const buffer = fs.readFileSync(file);
  const isPng = buffer.readUInt32BE(0) === 0x89504e47;
  if (isPng) return { type: 'png', buffer, width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  // JPEG: walk the markers to the first SOF segment.
  let offset = 2;
  while (offset < buffer.length) {
    const marker = buffer.readUInt16BE(offset);
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xffc0 && marker <= 0xffc3) {
      return { type: 'jpg', buffer, height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  throw new Error(`Unsupported image: ${file}`);
}

function figure(block) {
  const file = path.isAbsolute(block.image) ? block.image : path.resolve(shotsDir, block.image);
  if (!fs.existsSync(file)) throw new Error(`Figure not found: ${file}`);
  const { type, buffer, width, height } = imageSize(file);
  const scale = Math.min(MAX_IMAGE_W / width, (block.maxHeight || MAX_IMAGE_H) / height, 1);
  figureNumber += 1;
  const caption = block.caption ? `Figure ${figureNumber}. ${block.caption}` : `Figure ${figureNumber}.`;
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 60 },
      keepNext: true,
      children: [new ImageRun({ type, data: buffer, transformation: { width: Math.round(width * scale), height: Math.round(height * scale) } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: caption, italics: true, size: 18, color: '595959' })],
    }),
  ];
}

function table(block) {
  const columns = block.headers.length;
  const weights = block.widths && block.widths.length === columns ? block.widths : Array(columns).fill(1);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const widths = weights.map((weight) => Math.floor((weight / total) * CONTENT_DXA));
  widths[widths.length - 1] += CONTENT_DXA - widths.reduce((sum, width) => sum + width, 0);

  const row = (cells, isHeader) => new TableRow({
    tableHeader: isHeader,
    cantSplit: true,
    children: cells.map((text, index) => new TableCell({
      borders: BORDERS,
      width: { size: widths[index], type: WidthType.DXA },
      shading: isHeader ? { fill: 'D9EAF0', type: ShadingType.CLEAR, color: 'auto' } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ children: isHeader ? [new TextRun({ text: String(text), bold: true })] : runs(text) })],
    })),
  });

  return [
    new Table({ width: { size: CONTENT_DXA, type: WidthType.DXA }, columnWidths: widths, rows: [row(block.headers, true), ...block.rows.map((r) => row(r, false))] }),
    new Paragraph({ spacing: { after: 160 }, children: [] }),
  ];
}

function block(item) {
  switch (item.type) {
    case 'p':
      return [new Paragraph({ spacing: { after: 140 }, children: runs(item.text) })];
    case 'h2':
      return [new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(item.text)] })];
    case 'h3':
      return [new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(item.text)] })];
    case 'bullets':
      return item.items.map((text) => new Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { after: 80 }, children: runs(text) }));
    case 'steps': {
      listInstance += 1;
      const instance = listInstance;
      return item.items.map((text) => new Paragraph({ numbering: { reference: 'steps', level: 0, instance }, spacing: { after: 100 }, children: runs(text) }));
    }
    case 'note':
      return [new Paragraph({
        spacing: { before: 120, after: 200 },
        indent: { left: 360 },
        border: { left: { style: BorderStyle.SINGLE, size: 18, color: theme.accent, space: 12 } },
        children: runs(item.text),
      })];
    case 'figure':
      return figure(item);
    case 'table':
      return table(item);
    case 'pagebreak':
      return [new Paragraph({ children: [new PageBreak()] })];
    default:
      throw new Error(`Unknown block type "${item.type}"`);
  }
}

// ---------------------------------------------------------------- document
const children = [];

// Title page
children.push(
  new Paragraph({ spacing: { before: 2400, after: 200 }, children: [new TextRun({ text: spec.product || '', size: 28, color: theme.accent, bold: true })] }),
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(spec.title)] }),
  new Paragraph({ spacing: { after: 600 }, children: [new TextRun({ text: spec.subtitle || '', size: 30, color: '404040' })] }),
  ...(spec.intro || []).map((text) => new Paragraph({ spacing: { after: 140 }, children: runs(text) })),
  new Paragraph({ children: [new PageBreak()] }),
);

// Contents
if (spec.contents !== false) {
  children.push(
    new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Contents', bold: true, size: 32, color: theme.accent })] }),
    new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }),
    new Paragraph({ children: [new PageBreak()] }),
  );
}

for (const section of spec.sections) {
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(section.heading)] }));
  for (const item of section.blocks || []) children.push(...block(item));
  if (section.pageBreakAfter) children.push(new Paragraph({ children: [new PageBreak()] }));
}

const headingStyle = (id, name, size, color, before, after, outlineLevel) => ({
  id, name, basedOn: 'Normal', next: 'Normal', quickFormat: true,
  run: { font: theme.font, size, bold: true, color },
  paragraph: { spacing: { before, after }, keepNext: true, outlineLevel },
});

const doc = new Document({
  creator: spec.author || '',
  title: spec.title,
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: theme.font, size: 22 } } },
    paragraphStyles: [
      { id: 'Title', name: 'Title', basedOn: 'Normal', next: 'Normal', run: { font: theme.font, size: 56, bold: true, color: theme.heading }, paragraph: { spacing: { before: 0, after: 200 }, keepNext: true } },
      headingStyle('Heading1', 'Heading 1', 32, theme.accent, 360, 160, 0),
      headingStyle('Heading2', 'Heading 2', 26, theme.heading, 240, 120, 1),
      headingStyle('Heading3', 'Heading 3', 23, '404040', 180, 60, 2),
    ],
  },
  numbering: {
    config: [
      { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: 'steps', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: { page: { size: PAGE, margin: { top: 1300, bottom: 1300, left: MARGIN_X, right: MARGIN_X } } },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({ text: `${spec.footer || spec.title}  ·  Page `, size: 16, color: '808080' }),
            new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '808080' }),
          ],
        })],
      }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buffer) => {
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, buffer);
  console.log(`written ${path.resolve(outPath)} (${Math.round(buffer.length / 1024)} KB, ${figureNumber} figures)`);
});
