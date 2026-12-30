#!/bin/sh
# Builds GroundZero.apk. Needs Ubuntu's aapt, apksigner, zipalign, dalvik-exchange and libandroid-23-java, and a JDK.
# key.jks signs the app. Keep it: Android accepts an update only if the same key signed it.
set -eu
cd "$(dirname "$0")"; JAR=/usr/lib/android-sdk/platforms/android-23/android.jar; rm -rf out; mkdir -p out/cls out/stub out/assets
python3 page.py out/assets/index.html; cp fonts/OFL.txt out/assets/fonts-license.txt
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d out/stub stub/android/webkit/*.java
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -cp out/stub -d out/cls src/app/groundzero/simulator/*.java
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/cls
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I $JAR -F out/raw.apk
(cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 out/raw.apk out/aligned.apk
[ -f key.jks ] || keytool -genkeypair -keystore key.jks -storepass groundzero -alias app -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Ground Zero"
apksigner sign --ks key.jks --ks-pass pass:groundzero --min-sdk-version 24 --out GroundZero.apk out/aligned.apk
apksigner verify --verbose --min-sdk-version 24 GroundZero.apk; ls -l GroundZero.apk
