// Builds real .docx bytes with the features that make contracts hard to read and change.
import { strToU8, zipSync } from "fflate";

const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const r = (text, props = "") => `<w:r>${props && `<w:rPr>${props}</w:rPr>`}<w:t xml:space="preserve">${text}</w:t></w:r>`;
const p = (inner, props = "") => `<w:p>${props && `<w:pPr>${props}</w:pPr>`}${inner}</w:p>`;
const num = (level) => `<w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="1"/></w:numPr>`;

export const body = [
  p(r("Supply Agreement"), '<w:pStyle w:val="Title"/>'),
  p(r("Made between Oakfield Ltd. (&quot;Vendor&quot;) and Zycus Inc. (&quot;Customer&quot;).")),
  p(r("Payment"), '<w:pStyle w:val="Heading1"/>'),
  p(r("Customer shall pay within ") + r("10", "<w:b/>") + r(" days of rec") + r("eipt."), num(1)),
  p(r("Late amounts bear ") + `<w:ins w:id="1" w:author="a">${r("low ")}</w:ins><w:del w:id="2" w:author="a"><w:r><w:delText>huge </w:delText></w:r></w:del>` + r("interest."), num(1)),
  p(r("Exit"), '<w:pStyle w:val="Heading1"/>'),
  p(r("Either party may terminate for convenience upon 7 days\u2019 written notice.")),
  `<w:tbl><w:tr><w:tc>${p(r("Fee"))}</w:tc><w:tc>${p(r("100 &amp; tax"))}</w:tc></w:tr></w:tbl>`,
  p(r("Notices"), '<w:pStyle w:val="Heading1"/>'),
  p(r("Notices are sent by email.") + "<w:r><w:tab/></w:r>" + r("Always.")),
  "<w:sectPr/>",
].join("");

export function wordFile({ content = body, notes = true } = {}) {
  const style = (id, extra = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${id}"/>${extra}</w:style>`;
  const level = (index, text, format = "decimal", extra = "") => `<w:lvl w:ilvl="${index}"><w:start w:val="1"/><w:numFmt w:val="${format}"/>${extra}<w:lvlText w:val="${text}"/></w:lvl>`;
  return zipSync({
    "[Content_Types].xml": strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/></Types>'),
    "_rels/.rels": strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    "word/_rels/document.xml.rels": strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="s" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="n" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="f" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/></Relationships>'),
    "word/document.xml": strToU8(`<w:document ${ns}><w:body>${content}</w:body></w:document>`),
    "word/styles.xml": strToU8(`<w:styles ${ns}>${style("Title")}${style("Heading1", `<w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr>`)}</w:styles>`),
    "word/numbering.xml": strToU8(`<w:numbering ${ns}><w:abstractNum w:abstractNumId="0">${level(0, "%1.", "decimal", '<w:pStyle w:val="Heading1"/>')}${level(1, "%1.%2")}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`),
    "word/footnotes.xml": strToU8(`<w:footnotes ${ns}><w:footnote w:id="0"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>${notes ? `<w:footnote w:id="1">${p(r("A hidden cost."))}</w:footnote>` : ""}</w:footnotes>`),
  });
}
