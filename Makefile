.PHONY: test check zip icons policy-mac
VERSION := $(shell node -p "require('./extension/manifest.json').version")

test: check
	node --test 'test/*.test.js'

# Cek sintaks semua JS ekstensi.
check:
	@for f in $$(find extension -name '*.js'); do node --check "$$f" || exit 1; done
	@node -e "JSON.parse(require('fs').readFileSync('extension/manifest.json','utf8'))"
	@echo "sintaks OK"

zip: test
	@mkdir -p dist
	@rm -f dist/ruang-aman-anak-$(VERSION).zip
	cd extension && zip -qr ../dist/ruang-aman-anak-$(VERSION).zip . -x '.*'
	@echo "dist/ruang-aman-anak-$(VERSION).zip"

icons:
	python3 scripts/make_icons.py

# Pakai: make policy-mac EXT_ID=<id dari Chrome Web Store>
policy-mac:
	@mkdir -p dist
	./policy/macos/generate-mobileconfig.sh "$(EXT_ID)" dist/RuangAmanAnak-Chrome.mobileconfig
