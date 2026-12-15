.PHONY: serve dev test

serve:
	python3 -m http.server 8000

dev:
	npx vercel dev

test:
	node --test tests/*.test.js
