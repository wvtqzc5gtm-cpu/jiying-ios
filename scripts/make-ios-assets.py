# -*- coding: utf-8 -*-
"""生成 iOS 原生 App 图标（1024，无透明通道）与启动屏（2732×2732）。
用法：python ios-app/scripts/make-ios-assets.py
依赖：Pillow
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
IOS_APP = ROOT / "ios" / "App" / "App"
ICON_OUT = IOS_APP / "Assets.xcassets" / "AppIcon.appiconset" / "AppIcon-512@2x.png"
SPLASH_OUT = IOS_APP / "Assets.xcassets" / "Splash.imageset" / "splash-2732x2732.png"


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, c1, c2):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = lerp(c1, c2, t)
    return img


def rounded_mask(size, radius):
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def draw_icon(size=1024):
    """按 2 倍超采样绘制橙色拍立得图标，输出全出血不透明方图。"""
    S = size * 2
    img = gradient(S, (245, 150, 92), (211, 70, 34)).convert("RGBA")

    # 左上柔光
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-S * 0.25, -S * 0.35, S * 0.75, S * 0.55), fill=(255, 205, 150, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.12))
    img.alpha_composite(glow)

    # 拍立得卡片（先画在独立图层再旋转）
    cw, ch = int(S * 0.46), int(S * 0.545)
    card = Image.new("RGBA", (cw + 40, ch + 40), (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    pad = 20
    # 卡片阴影
    sh = Image.new("RGBA", card.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((pad + 6, pad + 16, pad + cw + 6, pad + ch + 16), radius=30, fill=(90, 25, 5, 120))
    card.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
    # 纸面
    cd = ImageDraw.Draw(card)
    cd.rounded_rectangle((pad, pad, pad + cw, pad + ch), radius=28, fill=(252, 246, 235, 255))

    # 照片区域
    mx, my = pad + int(cw * 0.065), pad + int(cw * 0.075)
    pw, ph = cw - int(cw * 0.13), int(cw * 0.84)
    photo = gradient(max(pw, ph), (250, 196, 112), (240, 132, 70)).crop((0, 0, pw, ph)).convert("RGBA")
    pd = ImageDraw.Draw(photo)
    # 太阳
    sun_r = int(pw * 0.165)
    pd.ellipse((int(pw * 0.62), int(ph * 0.12), int(pw * 0.62) + sun_r * 2, int(ph * 0.12) + sun_r * 2), fill=(253, 238, 201, 255))
    # 远山与近山
    pd.polygon([(0, int(ph * 0.72)), (int(pw * 0.30), int(ph * 0.40)), (int(pw * 0.55), int(ph * 0.68)),
                (int(pw * 0.72), int(ph * 0.52)), (pw, int(ph * 0.70)), (pw, ph), (0, ph)], fill=(46, 96, 100, 255))
    pd.polygon([(0, ph), (0, int(ph * 0.78)), (int(pw * 0.26), int(ph * 0.58)), (int(pw * 0.48), int(ph * 0.80)),
                (int(pw * 0.70), int(ph * 0.62)), (pw, int(ph * 0.84)), (pw, ph)], fill=(28, 66, 71, 255))
    # 两道金色反光线
    pd.line([(int(pw * 0.55), int(ph * 0.87)), (int(pw * 0.67), int(ph * 0.66))], fill=(240, 196, 92, 255), width=max(5, int(pw * 0.022)))
    pd.line([(int(pw * 0.65), int(ph * 0.90)), (int(pw * 0.75), int(ph * 0.71))], fill=(240, 196, 92, 255), width=max(5, int(pw * 0.022)))
    # 贴到卡片，裁成圆角
    pmask = rounded_mask(int(pw), 16) if pw == ph else Image.new("L", (pw, ph), 0)
    if pw != ph:
        ImageDraw.Draw(pmask).rounded_rectangle((0, 0, pw - 1, ph - 1), radius=int(cw * 0.045), fill=255)
    card.paste(photo, (mx, my), pmask)
    cd = ImageDraw.Draw(card)

    # 底部文字线与彩色条
    tx = mx
    ly = my + ph + int(ch * 0.06)
    cd.rounded_rectangle((tx, ly, tx + int(pw * 0.62), ly + int(ch * 0.032)), radius=8, fill=(40, 34, 30, 255))
    ly2 = ly + int(ch * 0.062)
    cd.rounded_rectangle((tx, ly2, tx + int(pw * 0.42), ly2 + int(ch * 0.026)), radius=7, fill=(104, 92, 80, 255))
    ly3 = ly2 + int(ch * 0.058)
    for i, col in enumerate([(231, 98, 48), (236, 176, 84), (84, 140, 165)]):
        x0 = tx + i * int(pw * 0.13)
        cd.rounded_rectangle((x0, ly3, x0 + int(pw * 0.10), ly3 + int(ch * 0.022)), radius=6, fill=col + (255,))

    # 旋转卡片并居中贴回
    angle = 8.5  # 逆时针轻微倾斜，顶部向右上扬
    rot = card.rotate(angle, resample=Image.BICUBIC, expand=True)
    px = (S - rot.width) // 2 - int(S * 0.012)
    py = (S - rot.height) // 2 - int(S * 0.004)
    img.alpha_composite(rot, (px, py))

    return img.convert("RGB").resize((size, size), Image.LANCZOS)


def load_font(paths, size):
    for p in paths:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()


def draw_splash(icon):
    """2732×2732 米白启动屏，中央为圆角 App 图标 + 品牌字。"""
    W = 2732
    bg = (244, 239, 229)
    canvas = Image.new("RGB", (W, W), bg)
    logo_size = 560
    logo = icon.resize((logo_size, logo_size), Image.LANCZOS).convert("RGBA")
    logo.putalpha(rounded_mask(logo_size, int(logo_size * 0.225)))
    # 图标投影
    shadow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    lx, ly = (W - logo_size) // 2, 880
    sd.rounded_rectangle((lx + 8, ly + 30, lx + logo_size + 8, ly + logo_size + 30), radius=int(logo_size * 0.225), fill=(60, 35, 20, 80))
    shadow = shadow.filter(ImageFilter.GaussianBlur(34))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), shadow)
    canvas.alpha_composite(logo, (lx, ly))

    d = ImageDraw.Draw(canvas)
    cjk = load_font([r"C:\Windows\Fonts\msyhbd.ttc", r"C:\Windows\Fonts\msyh.ttc",
                     "/System/Library/Fonts/PingFang.ttc", "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"], 150)
    latin = load_font([r"C:\Windows\Fonts\segoeuib.ttf", r"C:\Windows\Fonts\arialbd.ttf",
                       "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"], 40)

    def centered(text, font, y, fill, spacing=0):
        if spacing:
            widths = [d.textlength(ch, font=font) for ch in text]
            total = sum(widths) + spacing * (len(text) - 1)
            x = (W - total) / 2
            for ch, w in zip(text, widths):
                d.text((x, y), ch, font=font, fill=fill)
                x += w + spacing
        else:
            w = d.textlength(text, font=font)
            d.text(((W - w) / 2, y), text, font=font, fill=fill)

    latin_title = load_font([r"C:\Windows\Fonts\georgiab.ttf", r"C:\Windows\Fonts\timesbd.ttf",
                             "/System/Library/Fonts/Supplemental/Georgia Bold.ttf", "/System/Library/Fonts/NewYork.ttf",
                             "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"], 150)
    centered("LINKS", latin_title, 1512, (30, 28, 25), spacing=18)
    centered("INSTANT PHOTO STUDIO", latin, 1752, (143, 131, 114), spacing=14)
    return canvas.convert("RGB")


def main():
    icon = draw_icon(1024)
    ICON_OUT.parent.mkdir(parents=True, exist_ok=True)
    icon.save(ICON_OUT, "PNG", optimize=True)
    print("icon  ->", ICON_OUT, icon.size, icon.mode)

    splash = draw_splash(icon)
    splash.save(SPLASH_OUT, "PNG", optimize=True)
    print("splash->", SPLASH_OUT, splash.size, splash.mode)


if __name__ == "__main__":
    main()
