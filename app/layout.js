import './globals.css';
import './mini-exam-review.css';
import './apronso-parity.css';
import './public-release.css';
import './exam-hub-contrast.css';
import './desktop-shell-polish.css';
import './diagnostic-option-contrast.css';
import './screen-text-contrast.css';
import './ranking-header.css';
import './launch-splash.css';
import './native-polish.css';
import ClientRuntimeReporter from './components/ClientRuntimeReporter';
import StorageDurabilityNotice from './components/StorageDurabilityNotice';
import ServiceWorkerRegistration from './components/ServiceWorkerRegistration';
import NativeShell from './components/NativeShell';
import AppUpdateGate from './components/AppUpdateGate';

const SITE_URL='https://approvamais.pt';

export const metadata={
  metadataBase:new URL(SITE_URL),
  title:'APProva+ · Preparação para exames nacionais',
  description:'Preparação inteligente e adaptativa para os exames nacionais.',
  alternates:{canonical:'/'},
  openGraph:{
    type:'website',
    locale:'pt_PT',
    url:SITE_URL,
    siteName:'APProva+',
    title:'APProva+ · Preparação para exames nacionais',
    description:'Preparação inteligente e adaptativa para os exames nacionais.',
    images:[{url:'/opengraph-image',width:1200,height:630,alt:'APProva+ · Preparação inteligente para exames nacionais'}]
  },
  twitter:{
    card:'summary_large_image',
    title:'APProva+ · Preparação para exames nacionais',
    description:'Preparação inteligente e adaptativa para os exames nacionais.',
    images:['/opengraph-image']
  },
  icons:{icon:'/icons/favicon.ico?v=20261030-user-originals-v1',shortcut:'/icons/favicon.ico?v=20261030-user-originals-v1',apple:[{url:'/icons/apple-touch-icon.png?v=20261030-user-originals-v1',sizes:'180x180',type:'image/png'}]}
};
export const viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#08132e'};

// Apps Android/iOS (Capacitor): antes da primeira pintura, marca <html> com
// .nativeApp (mostra o ecrã de abertura aprovado, como na app instalada), pede já
// a imagem de abertura e esconde o splash nativo assim que a página pinta.
// Aluno que já tem progresso neste telemóvel (.returningStudent): antes de a app
// arrancar mostra o ecrã de arranque em vez da página de entrada pública, que de
// outro modo podia aparecer um instante antes da Home (visto no emulador, 2026-12-15).
// No browser não faz nada (o user agent da app tem "APProvaApp/<versão>").
const NATIVE_BOOT_SCRIPT="(function(){try{if(!/\\bAPProvaApp\\/\\d+/.test(navigator.userAgent))return;var d=document.documentElement;d.classList.add('nativeApp');try{if(!/[?&]recuperar=inicio(&|$)/.test(location.search||'')){var st=window.localStorage;if(st&&(st.getItem('a25')||st.getItem('a25-friends-beta')))d.classList.add('returningStudent')}}catch(e){}var l=document.createElement('link');l.rel='preload';l.as='image';l.type='image/webp';l.href='/brand/approva-splash-20261031.webp?v=20261031-android-v2';l.setAttribute('fetchpriority','high');document.head.appendChild(l);var hide=function(){try{var c=window.Capacitor,p=c&&c.Plugins&&c.Plugins.SplashScreen;if(p&&p.hide)p.hide()}catch(e){}};document.addEventListener('DOMContentLoaded',function(){requestAnimationFrame(function(){requestAnimationFrame(hide)})})}catch(e){}})();";

export default function RootLayout({children}){
  return <html lang="pt-PT" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:NATIVE_BOOT_SCRIPT}}/><link rel="preload" as="image" type="image/webp" href="/brand/approva-logo-light.webp"/><link rel="preload" as="image" type="image/webp" href="/brand/approva-splash-20261031.webp?v=20261031-android-v2" media="(display-mode: standalone)" fetchPriority="high"/></head><body>{children}<StorageDurabilityNotice/><ClientRuntimeReporter/><ServiceWorkerRegistration/><NativeShell/><AppUpdateGate/></body></html>;
}
