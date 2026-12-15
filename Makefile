.DEFAULT_GOAL := help
.PHONY: help serve dev test

PYTHON ?= $(shell command -v python3 2>/dev/null || command -v python 2>/dev/null || echo python3)

help:
	@echo "Available targets:"
	@echo "  help   Show this list"
	@echo "  serve  Serve the static site on http://localhost:8000"
	@echo "  dev    Run the site with Vercel functions (npx vercel dev)"
	@echo "  test   Run the Node.js test suite"

serve:
	$(PYTHON) -m http.server 8000

dev:
	npx vercel dev

test:
	node --test "tests/*.test.js"
