import random

from app.ai.base import AIProvider


class MockProvider(AIProvider):
    async def complete(self, prompt: str, system_prompt: str = "", model: str = "", custom_rules: list[dict] | None = None) -> dict:
        lines = prompt.count("\n") + 1
        has_import = "import" in prompt.lower()
        has_class = "class " in prompt
        has_func = "def " in prompt or "function " in prompt
        has_sql = "execute" in prompt.lower() or "query" in prompt.lower()
        has_html = "<" in prompt and ">" in prompt

        score = random.randint(45, 92)
        bugs = []
        security = []
        performance = []
        smells = []
        practices = []
        refs = []
        suggestions = []

        if lines > 20:
            smells.append({
                "type": "Long Method",
                "description": f"Code spans {lines} lines which may be too long for a single function/block.",
                "suggestion": "Consider breaking into smaller functions with single responsibility.",
            })

        if has_sql:
            security.append({
                "type": "SQL Injection",
                "severity": "high",
                "description": "Code appears to use dynamic SQL construction which may be vulnerable to injection.",
                "recommendation": "Use parameterized queries or an ORM instead of string concatenation.",
            })

        if has_html:
            security.append({
                "type": "XSS",
                "severity": "medium",
                "description": "HTML content detected without explicit sanitization.",
                "recommendation": "Ensure all user input is escaped before rendering in HTML.",
            })

        if has_func or has_class:
            bugs.append({
                "severity": "medium",
                "explanation": "Potential edge case: empty input or None values may cause unexpected behavior.",
                "suggested_fix": "Add input validation at the beginning of the function.",
            })

        if has_import:
            performance.append({
                "issue": "Import statements inside function bodies can cause repeated module lookups.",
                "impact": "low",
                "suggestion": "Move imports to the top of the file.",
            })

        smells.append({
            "type": "Magic Number",
            "description": "Code contains unexplained numeric literals.",
            "suggestion": "Extract magic numbers into named constants for clarity.",
        })

        practices.append({
            "principle": "Clean Code",
            "description": "Variable/function naming could be more descriptive.",
            "suggestion": "Use intention-revealing names that describe purpose and content.",
        })

        practices.append({
            "principle": "DRY",
            "description": "Some logic patterns appear repeated.",
            "suggestion": "Extract common patterns into reusable utility functions.",
        })

        if has_func:
            refs.append({
                "title": "Add Input Validation",
                "explanation": "Adding explicit validation makes the code more robust and self-documenting.",
                "code": f"def validated_function(data):\n    if not data:\n        raise ValueError('Input cannot be empty')\n    # ... rest of logic",
            })

        # Apply custom rules
        if custom_rules:
            for rule in custom_rules:
                severity = rule.get("severity", "medium")
                suggestions.append({
                    "priority": "P0" if severity in ("high", "critical") else "P1" if severity == "medium" else "P2",
                    "category": "custom_rule",
                    "title": rule.get("title", "Custom Rule"),
                    "description": rule.get("description", ""),
                    "effort": random.choice(["low", "medium", "high"]),
                    "impact": severity,
                })
                if severity in ("high", "critical"):
                    practices.append({
                        "principle": f"Custom: {rule.get('title', 'Rule')}",
                        "description": rule.get("description", ""),
                        "suggestion": f"Address {severity} severity custom rule.",
                    })

        # Generate prioritized suggestions from findings
        if bugs:
            suggestions.append({
                "priority": "P0",
                "category": "bug_fix",
                "title": "Fix potential bugs",
                "description": f"Address {len(bugs)} potential bug(s) to improve code reliability.",
                "effort": "medium",
                "impact": "high",
            })
        if security:
            suggestions.append({
                "priority": "P0",
                "category": "security",
                "title": "Address security vulnerabilities",
                "description": f"Fix {len(security)} security issue(s) to prevent potential attacks.",
                "effort": "high",
                "impact": "critical",
            })
        if performance:
            suggestions.append({
                "priority": "P1",
                "category": "performance",
                "title": "Optimize performance",
                "description": f"Address {len(performance)} performance issue(s) for better efficiency.",
                "effort": "medium",
                "impact": "medium",
            })
        if smells:
            suggestions.append({
                "priority": "P1",
                "category": "code_quality",
                "title": "Improve code quality",
                "description": f"Resolve {len(smells)} code smell(s) for better maintainability.",
                "effort": "low",
                "impact": "medium",
            })

        # Sort suggestions by priority
        priority_order = {"P0": 0, "P1": 1, "P2": 2}
        suggestions.sort(key=lambda x: priority_order.get(x["priority"], 3))

        return {
            "overall_score": score,
            "summary": f"This {lines}-line code snippet demonstrates {'object-oriented' if has_class else 'procedural'} programming. "
                       f"It contains {len(bugs)} potential bug(s) and {len(security)} security concern(s). "
                       f"Overall {'good' if score >= 70 else 'needs improvement in several areas'} structure with room for optimization.",
            "bugs": bugs,
            "security_issues": security,
            "performance": performance,
            "complexity": {
                "cyclomatic_complexity": random.randint(3, 15),
                "maintainability_index": random.randint(40, 90),
                "readability_score": random.randint(50, 95),
                "notes": "Complexity analysis based on control flow patterns, nesting depth, and code structure.",
            },
            "code_smells": smells,
            "best_practices": practices,
            "refactoring_suggestions": refs,
            "documentation": {
                "overall": f"Documentation is {'adequate' if score >= 60 else 'lacking'}. Key functions and classes should have docstrings.",
                "missing_docs": ["Module-level docstring", "Function parameters", "Return value documentation"],
                "suggested_documentation": '"""Module for code processing."""\n\ndef process(data):\n    """Process input data.\n    \n    Args:\n        data: Input data to process\n    \n    Returns:\n        Processed result\n    """',
            },
            "suggestions": suggestions,
            "tokens_used": random.randint(500, 2000),
        }
