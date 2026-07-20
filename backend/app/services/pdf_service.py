import json
from io import BytesIO

from fpdf import FPDF


def _safe_text(text: str) -> str:
    if not text:
        return ""
    text = text.replace("\u2018", "'").replace("\u2019", "'")
    text = text.replace("\u201c", '"').replace("\u201d", '"')
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    text = text.replace("\u2026", "...")
    text = text.replace("\u2192", "->").replace("\u2190", "<-")
    return text.encode("latin-1", errors="replace").decode("latin-1")


class ReviewPDF(FPDF):
    def header(self):
        self.set_font("Helvetica", "B", 14)
        self.cell(0, 10, "AI Code Review Report", align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(2)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}", align="C")

    def section_title(self, title: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 12)
        self.set_fill_color(240, 240, 240)
        self.cell(0, 8, _safe_text(title), fill=True, new_x="LMARGIN", new_y="NEXT")
        self.ln(3)

    def body_text(self, text: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 10)
        self.multi_cell(0, 5, _safe_text(text))
        self.ln(2)

    def indented_text(self, text: str, indent: int = 5):
        self.set_x(self.l_margin + indent)
        self.set_font("Helvetica", "", 10)
        self.multi_cell(self.w - self.l_margin - self.r_margin - indent, 5, _safe_text(text))

    def code_block(self, code: str):
        self.set_x(self.l_margin)
        self.set_font("Courier", "", 8)
        self.set_fill_color(245, 245, 245)
        self.multi_cell(0, 4, _safe_text(code), fill=True)

    def key_value(self, key: str, value: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 10)
        self.cell(50, 6, f"{key}:")
        self.set_font("Helvetica", "", 10)
        self.cell(0, 6, _safe_text(value), new_x="LMARGIN", new_y="NEXT")


def generate_review_pdf(review, result) -> bytes:
    pdf = ReviewPDF()
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.add_page()

    pdf.key_value("Title", review.title or "Untitled")
    pdf.key_value("Language", review.language)
    pdf.key_value("AI Model", review.ai_model)
    pdf.key_value("Date", review.created_at.strftime("%Y-%m-%d %H:%M") if review.created_at else "N/A")
    pdf.ln(5)

    pdf.section_title("Overall Score")
    score = result.overall_score
    bar_width = min(score * 1.7, 170)
    pdf.set_x(pdf.l_margin)
    pdf.set_fill_color(220, 220, 220)
    pdf.rect(10, pdf.get_y(), 170, 8, style="F")
    if score >= 70:
        pdf.set_fill_color(16, 185, 129)
    elif score >= 50:
        pdf.set_fill_color(245, 158, 11)
    else:
        pdf.set_fill_color(239, 68, 68)
    pdf.rect(10, pdf.get_y(), bar_width, 8, style="F")
    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 8, f"  {score}/100", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(3)

    pdf.section_title("Summary")
    pdf.body_text(result.summary)

    bugs = json.loads(result.bugs) if isinstance(result.bugs, str) else (result.bugs or [])
    if bugs:
        pdf.section_title(f"Bugs ({len(bugs)})")
        for bug in bugs:
            severity = bug.get("severity", "N/A").upper()
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, _safe_text(f"[{severity}] {bug.get('explanation', '')}"))
            if bug.get("suggested_fix"):
                pdf.set_font("Helvetica", "I", 9)
                pdf.indented_text(f"Fix: {bug['suggested_fix']}")
            pdf.ln(2)

    security = json.loads(result.security_issues) if isinstance(result.security_issues, str) else (result.security_issues or [])
    if security:
        pdf.section_title(f"Security Issues ({len(security)})")
        for issue in security:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, _safe_text(f"[{issue.get('severity', '').upper()}] {issue.get('type', 'N/A')}"))
            pdf.set_font("Helvetica", "", 9)
            pdf.indented_text(issue.get("description", ""))
            if issue.get("recommendation"):
                pdf.set_font("Helvetica", "I", 9)
                pdf.indented_text(f"Recommendation: {issue['recommendation']}")
            pdf.ln(2)

    perf = json.loads(result.performance) if isinstance(result.performance, str) else (result.performance or [])
    if perf:
        pdf.section_title(f"Performance ({len(perf)})")
        for p in perf:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, _safe_text(f"[{p.get('impact', '').upper()}] {p.get('issue', '')}"))
            if p.get("suggestion"):
                pdf.set_font("Helvetica", "I", 9)
                pdf.indented_text(f"Suggestion: {p['suggestion']}")
            pdf.ln(2)

    smells = json.loads(result.code_smells) if isinstance(result.code_smells, str) else (result.code_smells or [])
    if smells:
        pdf.section_title(f"Code Smells ({len(smells)})")
        for s in smells:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, _safe_text(s.get("type", "N/A")))
            pdf.set_font("Helvetica", "", 9)
            pdf.indented_text(s.get("description", ""))
            pdf.ln(2)

    cplx = json.loads(result.complexity) if isinstance(result.complexity, str) else (result.complexity or {})
    if cplx:
        pdf.section_title("Complexity")
        pdf.key_value("Cyclomatic Complexity", str(cplx.get("cyclomatic_complexity", "N/A")))
        pdf.key_value("Maintainability Index", str(cplx.get("maintainability_index", "N/A")))
        pdf.key_value("Readability Score", str(cplx.get("readability_score", "N/A")))
        if cplx.get("notes"):
            pdf.body_text(cplx["notes"])
        pdf.ln(2)

    bp = json.loads(result.best_practices) if isinstance(result.best_practices, str) else (result.best_practices or [])
    if bp:
        pdf.section_title("Best Practices")
        for b in bp:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, _safe_text(b.get("principle", "N/A")))
            pdf.set_font("Helvetica", "", 9)
            pdf.indented_text(b.get("suggestion", ""))
            pdf.ln(2)

    refs = json.loads(result.refactoring_suggestions) if isinstance(result.refactoring_suggestions, str) else (result.refactoring_suggestions or [])
    if refs:
        pdf.section_title("Refactoring Suggestions")
        for ref in refs:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, _safe_text(ref.get("title", "N/A")))
            pdf.set_font("Helvetica", "", 9)
            pdf.body_text(ref.get("explanation", ""))
            if ref.get("code"):
                pdf.code_block(ref["code"][:2000])
            pdf.ln(3)

    docs = json.loads(result.documentation) if isinstance(result.documentation, str) else (result.documentation or {})
    if docs:
        pdf.section_title("Documentation")
        if docs.get("overall"):
            pdf.body_text(docs["overall"])
        missing = docs.get("missing_docs", [])
        if missing:
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(0, 6, "Missing Documentation:")
            for m in missing:
                pdf.indented_text(f"- {m}")
            pdf.ln(2)

    pdf.section_title("Analysis Stats")
    pdf.key_value("Tokens Used", str(result.tokens_used))
    pdf.key_value("Processing Time", f"{result.processing_time_ms}ms")

    return bytes(pdf.output())
