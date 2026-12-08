#!/usr/bin/env python3
"""Deriva os ícones e o ecrã de abertura das apps nativas a partir da arte APROVADA.

🔒 Os ficheiros de origem estão bloqueados (AGENTS.md, "Ícone Android bloqueado"):
este script só os LÊ e escreve cópias redimensionadas dentro de mobile/android e
mobile/ios. Nunca reescreve, recomprime nem move os originais.

- Android (ícone adaptativo, minSdk 26): reproduz o que o Chrome faz com o
  maskable-512 aprovado na app instalada — a imagem inteira ocupa a zona visível
  do launcher (72 de 108 dp) e a margem à volta prolonga os píxeis da borda.
- iOS: AppIcon 1024 a partir do icon_1024_fullbleed aprovado (o iOS aplica a máscara).
- Abertura: a imagem aprovada do ecrã de abertura (public/brand/approva-splash-20261031.png),
  centrada sobre as mesmas cores de fundo do launch-splash.css.

O resultado tem de ser confirmado pelo product owner num telemóvel real.
Uso: python3 mobile/scripts/derive-native-icons.py (a partir da raiz do repositório).
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
MASKABLE = ROOT / "public/icons/maskable-512.png"
FULLBLEED = ROOT / "assets/brand/icon_1024_fullbleed-20261031.png"
SPLASH_ART = ROOT / "public/brand/approva-splash-20261031.png"
RES = ROOT / "mobile/android/app/src/main/res"
IOS_ASSETS = ROOT / "mobile/ios/App/App/Assets.xcassets"
TOP, BOTTOM, NAVY = (0x02, 0x1A, 0x48), (0x00, 0x0C, 0x2F), (0x01, 0x13, 0x3D)

DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def load(path):
    with Image.open(path) as im:
        return im.convert("RGB").copy()


def save_png(im, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, format="PNG", optimize=True)


def padded_layer(art, layer):
    """Camada de 108 dp: a arte nos 72 dp centrais e a borda prolongada à volta."""
    inner = round(layer * 72 / 108)
    pad = (layer - inner) // 2
    tail = layer - inner - pad
    body = art.resize((inner, inner), Image.LANCZOS)
    canvas = Image.new("RGB", (layer, layer))
    canvas.paste(body, (pad, pad))
    # Faixas: linha/coluna da borda esticada; cantos: o píxel do canto.
    canvas.paste(body.crop((0, 0, inner, 1)).resize((inner, pad)), (pad, 0))
    canvas.paste(body.crop((0, inner - 1, inner, inner)).resize((inner, tail)), (pad, pad + inner))
    canvas.paste(body.crop((0, 0, 1, inner)).resize((pad, inner)), (0, pad))
    canvas.paste(body.crop((inner - 1, 0, inner, inner)).resize((tail, inner)), (pad + inner, pad))
    for (x, y, w, h, px) in ((0, 0, pad, pad, (0, 0)), (pad + inner, 0, tail, pad, (inner - 1, 0)),
                             (0, pad + inner, pad, tail, (0, inner - 1)), (pad + inner, pad + inner, tail, tail, (inner - 1, inner - 1))):
        canvas.paste(Image.new("RGB", (w, h), body.getpixel(px)), (x, y))
    return canvas


def android_icons():
    art = load(MASKABLE)
    for name, scale in DENSITIES.items():
        layer = round(108 * scale)
        save_png(padded_layer(art, layer), RES / f"mipmap-{name}/ic_launcher_foreground.png")
        # Ícones antigos (sem máscara adaptativa): o maskable inteiro, como na zona visível.
        legacy = round(48 * scale)
        square = art.resize((legacy, legacy), Image.LANCZOS)
        save_png(square, RES / f"mipmap-{name}/ic_launcher.png")
        mask = Image.new("L", (legacy * 4, legacy * 4), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, legacy * 4 - 1, legacy * 4 - 1), fill=255)
        round_icon = Image.new("RGBA", (legacy, legacy), (0, 0, 0, 0))
        round_icon.paste(square, (0, 0), mask.resize((legacy, legacy), Image.LANCZOS))
        round_icon.save(RES / f"mipmap-{name}/ic_launcher_round.png", format="PNG", optimize=True)
    corner = art.getpixel((1, 1))
    (RES / "values/ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        f'    <color name="ic_launcher_background">#{corner[0]:02X}{corner[1]:02X}{corner[2]:02X}</color>\n'
        "</resources>\n"
    )
    # O vetor de exemplo do Capacitor não pode sobrepor-se ao ícone aprovado.
    (RES / "drawable-v24/ic_launcher_foreground.xml").unlink(missing_ok=True)


def banded(width, height):
    canvas = Image.new("RGB", (width, height), TOP)
    canvas.paste(Image.new("RGB", (width, height - height // 2), BOTTOM), (0, height // 2))
    return canvas


def contain(art, width, height):
    """Imagem aprovada inteira, centrada (como background-size:contain)."""
    canvas = banded(width, height)
    scale = min(width / art.width, height / art.height)
    size = (max(1, round(art.width * scale)), max(1, round(art.height * scale)))
    canvas.paste(art.resize(size, Image.LANCZOS), ((width - size[0]) // 2, (height - size[1]) // 2))
    return canvas


# Tamanhos do modelo do Capacitor (Android 8–11 esticam esta imagem ao ecrã).
ANDROID_SPLASH = {
    "drawable": (480, 320),
    "drawable-land-mdpi": (480, 320), "drawable-land-hdpi": (800, 480), "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960), "drawable-land-xxxhdpi": (1920, 1280),
    "drawable-port-mdpi": (320, 480), "drawable-port-hdpi": (480, 800), "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (960, 1600), "drawable-port-xxxhdpi": (1280, 1920),
}


def android_splash():
    art = load(SPLASH_ART)
    for folder, (width, height) in ANDROID_SPLASH.items():
        (RES / folder / "splash.png").unlink(missing_ok=True)
        target = RES / folder / "splash.jpg"
        target.parent.mkdir(parents=True, exist_ok=True)
        contain(art, width, height).save(target, format="JPEG", quality=88, optimize=True, progressive=False)


def ios_assets():
    icon = load(FULLBLEED)  # RGB, sem transparência (exigência da App Store)
    save_png(icon, IOS_ASSETS / "AppIcon.appiconset/AppIcon-512@2x.png")
    art = load(SPLASH_ART)
    # Mais alta do que qualquer iPhone: com "aspect fill" o iOS corta só as faixas
    # de cor, e a imagem aprovada fica inteira à largura do ecrã.
    tall = contain(art, art.width, round(art.width * 2.5))
    imageset = IOS_ASSETS / "Splash.imageset"
    for old in imageset.glob("*.png"):
        old.unlink()
    save_png(tall, imageset / "splash.png")
    (imageset / "Contents.json").write_text(
        '{\n  "images" : [\n    {\n      "idiom" : "universal",\n      "filename" : "splash.png"\n    }\n  ],\n'
        '  "info" : {\n    "version" : 1,\n    "author" : "xcode"\n  }\n}\n'
    )
    return tall.size


def store_icon():
    """Ícone 512x512 da ficha da Google Play: o fullbleed aprovado reduzido (a loja aplica a máscara)."""
    art = load(FULLBLEED)
    target = ROOT / "mobile/store/google-play-icon-512.png"
    target.parent.mkdir(parents=True, exist_ok=True)
    save_png(art.resize((512, 512), Image.LANCZOS).convert("RGBA"), target)  # a Play pede PNG de 32 bits


if __name__ == "__main__":
    android_icons()
    android_splash()
    store_icon()
    size = ios_assets()
    print(f"Ícones e abertura derivados (iOS splash {size[0]}x{size[1]}). Originais intactos.")
