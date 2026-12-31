#!/bin/bash
# Um caso da experiência: provoca a falha e corre os testes (harness de antes ou de depois).
caso=$1; pasta=$2; L=com.google.android.apps.nexuslauncher; APP=pt.approvamais.app.teste; R=e2e-android/report.json
mkdir -p e2e-android
espera(){ until grep -q "$1" $R 2>/dev/null; do sleep 1; done; }
case $caso in
  sonda) bash exp/sonda.sh; exit 0;;
  aviso) adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell su 0 kill -STOP $(adb shell pidof $L); adb shell input keyevent 82; sleep 8; adb shell dumpsys window windows | grep -oE 'Application Not Responding[^}]*' | sort -u;;
  congelado) adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell su 0 kill -STOP $(adb shell pidof $L);;
  adb1) (espera "service workers registados"; sleep 9; echo "### adb reconnect"; adb reconnect device) &;;
  adb2) (espera "arranque · segunda abertura"; sleep 12; echo "### adb reconnect"; adb reconnect device) &;;
  site) adb shell su 0 iptables -I OUTPUT -p udp --dport 53 -j REJECT; echo "### DNS bloqueado"; (sleep 45; adb shell su 0 iptables -D OUTPUT -p udp --dport 53 -j REJECT; echo "### DNS de volta") &;;
  app) (espera "arranque · segunda abertura"; sleep 1; echo "### app bloqueada"; adb shell su 0 kill -STOP $(adb shell pidof $APP); adb shell input tap 500 1200) &;;
esac
/tmp/approva-playwright/node_modules/.bin/playwright test --config=mobile/$pasta/playwright.config.mjs android.spec.mjs; echo "### CASO $caso $pasta SAIDA $?"
