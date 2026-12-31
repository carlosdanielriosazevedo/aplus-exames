#!/bin/bash
# Sonda: como se comporta o Android com um aviso de «não responde».
L=com.google.android.apps.nexuslauncher
mkdir -p e2e-android
avisos(){ echo "avisos: $(adb shell dumpsys window windows | grep -oE 'Application (Not Responding|Error)[^}]*' | sort -u | tr '\n' ';')"; }
foto(){ adb exec-out screencap -p > "e2e-android/$1.png"; }
bloquear(){ adb shell input keyevent KEYCODE_HOME; sleep 3; P=$(adb shell pidof $L); echo "launcher $P"; adb shell su 0 kill -STOP $P; T=$(date +%s); adb shell input keyevent 82; echo "a tecla demorou $(( $(date +%s)-T )) s"; sleep 8; }
echo "== 0"; adb devices -l; adb shell su 0 id; echo "sdk $(adb shell getprop ro.build.version.sdk) launcher $(adb shell pidof $L) hide=$(adb shell settings get global hide_error_dialogs)"; avisos
echo "== 1 aviso com a definição por omissão"; bloquear; avisos; foto sonda-1; adb shell uiautomator dump /sdcard/u.xml; adb shell cat /sdcard/u.xml | grep -oE '(resource-id|text)="[^"]+"' | sort -u | head -30
echo "== 2 ligar hide_error_dialogs com o aviso aberto"; adb shell settings put global hide_error_dialogs 1; sleep 3; avisos
echo "== 3 CLOSE_SYSTEM_DIALOGS"; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS; sleep 3; avisos; echo "launcher $(adb shell pidof $L)"; foto sonda-3
echo "== 4 bloquear com hide_error_dialogs=1"; bloquear; avisos; echo "launcher $(adb shell pidof $L)"; foto sonda-4
echo "== 5 registo"; adb logcat -d -b events -s am_anr am_kill am_proc_died | tail -12; adb logcat -g -b events
echo "== 6 adb"; adb devices -l; echo "adbd $(adb shell pidof adbd)"; adb reconnect device; adb shell echo voltou; adb devices -l; echo "adbd $(adb shell pidof adbd)"; sleep 3; adb devices -l
