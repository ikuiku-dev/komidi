#!/bin/zsh
# Bangun Komidi.app (dan Komidi.dmg) dari kode sumber. Pakai: ./kemas.sh [folder tujuan, bawaan: dist]
set -e; cd "${0:A:h}"; export PATH="$HOME/.cargo/bin:$PATH"
node tools/catatan-rilis.mjs
cargo build --release
V="$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)"
D="${1:-dist}"; A="$D/Komidi.app"; rm -rf "$A" "$D/Komidi.dmg"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
cp target/release/komidi "$A/Contents/MacOS/Komidi"; cp icons/icon.icns "$A/Contents/Resources/Komidi.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Komidi</string><key>CFBundleDisplayName</key><string>Komidi</string>
<key>CFBundleIdentifier</key><string>id.komidi.arcade</string><key>CFBundleExecutable</key><string>Komidi</string>
<key>CFBundleIconFile</key><string>Komidi</string><key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>$V</string><key>CFBundleVersion</key><string>10</string>
<key>LSMinimumSystemVersion</key><string>12.0</string><key>LSApplicationCategoryType</key><string>public.app-category.entertainment</string>
<key>NSHighResolutionCapable</key><true/><key>LSAppNapIsDisabled</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
P
codesign --force --sign - "$A"
hdiutil create -quiet -volname Komidi -srcfolder "$A" -format UDZO "$D/Komidi.dmg"
du -sh "$A" "$D/Komidi.dmg"
