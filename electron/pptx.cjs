/* Export to PowerPoint (feature 8 after Phase 4), desktop app only. No library: a .pptx file is a zip
   of XML parts (Office Open XML, ECMA-376). makePptx() builds the smallest complete set PowerPoint
   expects (presentation, one master, one blank layout, a theme, a notes master, then per slide the
   slide, its picture and its notes) and packs it with zip() below (deflate from Node's zlib).
   Each slide: its picture as the slide background (the design, shapes, images, 3D, charts, code:
   everything except the text), the text as real PowerPoint text boxes on top at the same place,
   size, color and font, and the speaker notes. 1920 slide px = 12192000 EMU (13.333 in), so 1 px =
   6350 EMU, and 1 px of type = 0.5 pt. Fonts: the theme's font names; PowerPoint uses another font
   if that one is not installed on the computer. */
const zlib = require('zlib');

const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const CT = 'application/vnd.openxmlformats-officedocument.';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const EMU = 6350, W = 12192000, H = 6858000;
const x = function(s){ return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
const rels = function(list){ return HEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + list.map(function(r){ return '<Relationship Id="' + r[0] + '" Type="' + (r[1].indexOf('http') === 0 ? r[1] : REL + r[1]) + '" Target="' + r[2] + '"/>'; }).join('') + '</Relationships>'; };
const GRP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
const CLRMAP = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';

function theme(name){
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  return HEAD + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="' + name + '"><a:themeElements>' +
    '<a:clrScheme name="Presentation Hub"><a:dk1><a:srgbClr val="0A1222"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="162036"/></a:dk2><a:lt2><a:srgbClr val="E9EEF6"/></a:lt2>' +
    '<a:accent1><a:srgbClr val="88AAFF"/></a:accent1><a:accent2><a:srgbClr val="AEDDE8"/></a:accent2><a:accent3><a:srgbClr val="7FC4C9"/></a:accent3><a:accent4><a:srgbClr val="8E9AB1"/></a:accent4><a:accent5><a:srgbClr val="33466E"/></a:accent5><a:accent6><a:srgbClr val="55627E"/></a:accent6>' +
    '<a:hlink><a:srgbClr val="88AAFF"/></a:hlink><a:folHlink><a:srgbClr val="AEDDE8"/></a:folHlink></a:clrScheme>' +
    '<a:fontScheme name="Presentation Hub"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
    '<a:fmtScheme name="Presentation Hub"><a:fillStyleLst>' + fill + fill + fill + '</a:fillStyleLst>' +
    '<a:lnStyleLst><a:ln w="6350">' + fill + '</a:ln><a:ln w="12700">' + fill + '</a:ln><a:ln w="19050">' + fill + '</a:ln></a:lnStyleLst>' +
    '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
    '<a:bgFillStyleLst>' + fill + fill + fill + '</a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';
}
function master(){
  return HEAD + '<p:sldMaster ' + NS + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + GRP + '</p:spTree></p:cSld>' + CLRMAP +
    '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>' +
    '<p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"/></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="2800"/></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"/></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>';
}
function layout(){
  return HEAD + '<p:sldLayout ' + NS + ' type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>' + GRP + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>';
}
function notesMaster(){
  const ph = function(id, name, type, idx, off, ext){ return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + name + '"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="' + type + '"' + (idx ? ' idx="' + idx + '"' : '') + '/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + off[0] + '" y="' + off[1] + '"/><a:ext cx="' + ext[0] + '" cy="' + ext[1] + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>' + (type === 'body' ? '<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody>' : '') + '</p:sp>'; };
  return HEAD + '<p:notesMaster ' + NS + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + GRP +
    ph(2, 'Slide Image Placeholder 1', 'sldImg', 2, [381000, 685800], [6096000, 3429000]) +
    ph(3, 'Notes Placeholder 2', 'body', 3, [685800, 4343400], [5486400, 4114800]) +
    '</p:spTree></p:cSld>' + CLRMAP + '<p:notesStyle><a:lvl1pPr><a:defRPr sz="1200"/></a:lvl1pPr></p:notesStyle></p:notesMaster>';
}
function notesSlide(text){
  const paras = String(text || '').split(/\n+/).map(function(t){ return '<a:p><a:r><a:rPr lang="en-US" dirty="0"/><a:t>' + x(t) + '</a:t></a:r></a:p>'; }).join('') || '<a:p><a:endParaRPr lang="en-US"/></a:p>';
  return HEAD + '<p:notes ' + NS + '><p:cSld><p:spTree>' + GRP +
    '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>' +
    '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" idx="1"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>' + paras + '</p:txBody></p:sp>' +
    '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>';
}
/* One text box. t: { x, y, w, h (slide px), text, size (px), color (RRGGBB), bold, italic, align, font, oneLine } */
function textBox(t, id){
  const algn = { left: 'l', start: 'l', center: 'ctr', right: 'r', end: 'r', justify: 'just' }[t.align] || 'l';
  const off = '<a:off x="' + Math.round(t.x * EMU) + '" y="' + Math.round(t.y * EMU) + '"/><a:ext cx="' + Math.max(EMU, Math.round(t.w * EMU)) + '" cy="' + Math.max(EMU, Math.round(t.h * EMU)) + '"/>';
  const rpr = '<a:rPr lang="en-US" sz="' + Math.max(100, Math.min(400000, Math.round(t.size * 50))) + '"' + (t.bold ? ' b="1"' : '') + (t.italic ? ' i="1"' : '') + ' dirty="0"><a:solidFill><a:srgbClr val="' + (/^[0-9A-F]{6}$/.test(t.color) ? t.color : 'FFFFFF') + '"/></a:solidFill>' +
    (t.font ? '<a:latin typeface="' + x(t.font) + '"/><a:cs typeface="' + x(t.font) + '"/>' : '') + '</a:rPr>';
  const paras = String(t.text).split('\n').map(function(line){ return '<a:p><a:pPr algn="' + algn + '"/>' + (line ? '<a:r>' + rpr + '<a:t>' + x(line) + '</a:t></a:r>' : '<a:endParaRPr lang="en-US" sz="' + Math.round(t.size * 50) + '"/>') + '</a:p>'; }).join('');
  return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Text ' + (id - 1) + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm>' + off + '</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>' +
    '<p:txBody><a:bodyPr wrap="' + (t.oneLine ? 'none' : 'square') + '" lIns="0" tIns="0" rIns="0" bIns="0" rtlCol="0" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/>' + paras + '</p:txBody></p:sp>';
}
function slide(s){
  return HEAD + '<p:sld ' + NS + '><p:cSld><p:bg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId2"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:effectLst/></p:bgPr></p:bg><p:spTree>' + GRP +
    (s.texts || []).map(function(t, i){ return textBox(t, i + 2); }).join('') + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}

/* slides: [{ jpg: Buffer, texts: [...], note: '' }]; returns the .pptx as a Buffer. */
function makePptx(slides, title){
  const files = [], add = function(name, data){ files.push([name, Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8')]); };
  const n = slides.length, now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  let types = '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
    '<Override PartName="/ppt/presentation.xml" ContentType="' + CT + 'presentationml.presentation.main+xml"/>' +
    '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="' + CT + 'presentationml.slideMaster+xml"/>' +
    '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="' + CT + 'presentationml.slideLayout+xml"/>' +
    '<Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="' + CT + 'presentationml.notesMaster+xml"/>' +
    '<Override PartName="/ppt/theme/theme1.xml" ContentType="' + CT + 'theme+xml"/><Override PartName="/ppt/theme/theme2.xml" ContentType="' + CT + 'theme+xml"/>' +
    '<Override PartName="/ppt/presProps.xml" ContentType="' + CT + 'presentationml.presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="' + CT + 'presentationml.viewProps+xml"/>' +
    '<Override PartName="/ppt/tableStyles.xml" ContentType="' + CT + 'presentationml.tableStyles+xml"/>' +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="' + CT + 'extended-properties+xml"/>';
  for (let i = 1; i <= n; i++) types += '<Override PartName="/ppt/slides/slide' + i + '.xml" ContentType="' + CT + 'presentationml.slide+xml"/><Override PartName="/ppt/notesSlides/notesSlide' + i + '.xml" ContentType="' + CT + 'presentationml.notesSlide+xml"/>';
  add('[Content_Types].xml', HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + types + '</Types>');
  add('_rels/.rels', rels([['rId1', 'officeDocument', 'ppt/presentation.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', 'extended-properties', 'docProps/app.xml']]));
  add('docProps/core.xml', HEAD + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
    '<dc:title>' + x(title) + '</dc:title><dc:creator>Presentation Hub</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified></cp:coreProperties>');
  add('docProps/app.xml', HEAD + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Presentation Hub</Application><Slides>' + n + '</Slides><Notes>' + n + '</Notes></Properties>');
  /* presentation.xml and its links: rId1 master, rId2 notes master, rId3 theme, rId4-6 properties, then the slides. */
  const pr = [['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'], ['rId2', 'notesMaster', 'notesMasters/notesMaster1.xml'], ['rId3', 'theme', 'theme/theme1.xml'],
    ['rId4', 'presProps', 'presProps.xml'], ['rId5', 'viewProps', 'viewProps.xml'], ['rId6', 'tableStyles', 'tableStyles.xml']];
  let ids = '';
  for (let i = 1; i <= n; i++){ pr.push(['rId' + (6 + i), 'slide', 'slides/slide' + i + '.xml']); ids += '<p:sldId id="' + (255 + i) + '" r:id="rId' + (6 + i) + '"/>'; }
  add('ppt/presentation.xml', HEAD + '<p:presentation ' + NS + ' saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst>' +
    '<p:sldIdLst>' + ids + '</p:sldIdLst><p:sldSz cx="' + W + '" cy="' + H + '"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>');
  add('ppt/_rels/presentation.xml.rels', rels(pr));
  add('ppt/presProps.xml', HEAD + '<p:presentationPr ' + NS + '/>');
  add('ppt/viewProps.xml', HEAD + '<p:viewPr ' + NS + '/>');
  add('ppt/tableStyles.xml', HEAD + '<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>');
  add('ppt/theme/theme1.xml', theme('Presentation Hub'));
  add('ppt/theme/theme2.xml', theme('Presentation Hub notes'));
  add('ppt/slideMasters/slideMaster1.xml', master());
  add('ppt/slideMasters/_rels/slideMaster1.xml.rels', rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']]));
  add('ppt/slideLayouts/slideLayout1.xml', layout());
  add('ppt/slideLayouts/_rels/slideLayout1.xml.rels', rels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]));
  add('ppt/notesMasters/notesMaster1.xml', notesMaster());
  add('ppt/notesMasters/_rels/notesMaster1.xml.rels', rels([['rId1', 'theme', '../theme/theme2.xml']]));
  slides.forEach(function(s, k){
    const i = k + 1;
    add('ppt/slides/slide' + i + '.xml', slide(s));
    add('ppt/slides/_rels/slide' + i + '.xml.rels', rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'image', '../media/image' + i + '.jpeg'], ['rId3', 'notesSlide', '../notesSlides/notesSlide' + i + '.xml']]));
    add('ppt/media/image' + i + '.jpeg', s.jpg);
    add('ppt/notesSlides/notesSlide' + i + '.xml', notesSlide(s.note));
    add('ppt/notesSlides/_rels/notesSlide' + i + '.xml.rels', rels([['rId1', 'notesMaster', '../notesMasters/notesMaster1.xml'], ['rId2', 'slide', '../slides/slide' + i + '.xml']]));
  });
  return zip(files);
}

/* A plain zip (PKZIP 2.0): deflated entries, local headers, a central directory, the end record. */
function zip(files){
  const parts = [], central = []; let at = 0;
  const DOS_TIME = 0, DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  files.forEach(function(f){
    const name = Buffer.from(f[0], 'utf8'), data = f[1], crc = zlib.crc32(data) >>> 0;
    const packed = /\.jpe?g$/i.test(f[0]) ? data : zlib.deflateRawSync(data, { level: 9 }), method = packed === data ? 0 : 8;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(DOS_TIME, 10); lh.writeUInt16LE(DOS_DATE, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(packed.length, 18); lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(method, 10);
    ch.writeUInt16LE(DOS_TIME, 12); ch.writeUInt16LE(DOS_DATE, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(packed.length, 20); ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(name.length, 28); ch.writeUInt16LE(0, 30); ch.writeUInt16LE(0, 32); ch.writeUInt16LE(0, 34); ch.writeUInt16LE(0, 36); ch.writeUInt32LE(0, 38); ch.writeUInt32LE(at, 42);
    parts.push(lh, name, packed); central.push(ch, name);
    at += 30 + name.length + packed.length;
  });
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(0, 4); end.writeUInt16LE(0, 6); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(at, 16); end.writeUInt16LE(0, 20);
  return Buffer.concat(parts.concat([cd, end]));
}
module.exports = { makePptx: makePptx, zip: zip };
