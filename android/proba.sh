#!/bin/bash
# Provjera na emulatoru: igra se otvori bez mreže, klikne se kroz nju i slika zaslon.
O=$PWD/izlaz; P=hr.mfdigital.jednorog
adb shell svc wifi disable; adb shell svc data disable
adb shell wm size 1340x800; adb shell wm density 213; sleep 3   # razlučivost Galaxy Taba A9
adb logcat -c
# prozor "... isn't responding" sustavnih aplikacija emulatora (npr. Pixel Launcher) krade unos: zatvori ga
cisti() { for q in 1 2 3 4 5 6; do F=$(adb shell dumpsys window | grep mCurrentFocus); case "$F" in *"Not Responding"*mfdigital*) echo "IGRA NE ODGOVARA: $F" | tee -a $O/anr-prozor.txt; return;; *"Not Responding"*) echo "zatvaram: $F" | tee -a $O/anr-prozor.txt; adb shell input keyevent KEYCODE_TAB; adb shell input keyevent KEYCODE_TAB; adb shell input keyevent KEYCODE_ENTER; sleep 4;; *) return;; esac; done; }
cisti
adb shell settings put secure immersive_mode_confirmations confirmed
# 1) verzija koja se instalira na tablet
adb install -r $O/jednorog.apk
adb shell am start -W -n $P.proba/$P.MainActivity > $O/start.txt
sleep 25; cisti; adb exec-out screencap -p > $O/01-proba.png
adb shell input keyevent BACK; sleep 1; adb exec-out screencap -p > $O/02-natrag.png
adb shell am force-stop $P.proba
# 2) razvojna verzija s pristupom igri iznutra
adb get-state || { echo 'EMULATOR SE UGASIO' | tee $O/proba.txt; exit 0; }
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n $P.razvoj/$P.MainActivity
sleep 20; cisti
pip install -q websocket-client
timeout 600 python3 -u android/proba.py $O $P.razvoj 2>&1 | tee $O/proba.txt
timeout 30 adb logcat -d > $O/logcat.txt
adb shell dumpsys package $P.proba | grep -A12 "permissions" > $O/dozvole.txt
adb shell pm list packages | grep -i tts > $O/tts.txt
exit 0
