"""Compose App Store marketing artwork from real Duelo Bíblico UI captures."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
import math

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "artifacts/app-store/raw"
OUTPUT = ROOT / "artifacts/app-store/campaign"
ART = ROOT / "artifacts/app-store/assets/atmosfera-dourada.png"
ICON = ROOT / "assets/images/appicon-ios.png"
FONT = "/System/Library/Fonts/Avenir Next.ttc"

NAVY = (8, 20, 39)
NAVY_2 = (15, 39, 68)
GOLD = (245, 198, 103)
IVORY = (255, 249, 237)
INK = (15, 35, 59)

CARDS = [
    ("01-home", ("A Bíblia entra", "em jogo."), "Conheça a Palavra. Desafie quem você ama.", "dark"),
    ("02-setup", ("Seu duelo.", "Suas regras."), "Jogue sozinho ou reúna seu grupo.", "light"),
    ("03-game", ("Pense rápido.", "Acerte em cheio."), "Perguntas bíblicas para testar seu conhecimento.", "dark"),
    ("04-result", ("Cada partida,", "uma conquista."), "Veja seus acertos e aprenda com cada resposta.", "dark"),
    ("05-verse", ("Uma palavra", "para o seu dia."), "Leia, reflita e compartilhe.", "light"),
]


def font(size, weight=8):
    return ImageFont.truetype(FONT, size, index=weight)


def cover(image, size):
    return ImageOps.fit(image, size, method=Image.Resampling.LANCZOS, centering=(0.5, 0.5))


def radial_layer(size, center, radius, color, opacity):
    w, h = size
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    pixels = layer.load()
    cx, cy = center
    for y in range(h):
        for x in range(w):
            distance = math.hypot((x - cx) / radius[0], (y - cy) / radius[1])
            alpha = int(opacity * max(0.0, 1.0 - distance) ** 2)
            if alpha:
                pixels[x, y] = (*color, alpha)
    return layer


def background(size, theme, index):
    w, h = size
    if theme == "dark":
        base = cover(Image.open(ART).convert("RGB"), size).convert("RGBA")
        veil = Image.new("RGBA", size, (*NAVY, 177 if index == 0 else 193))
        base = Image.alpha_composite(base, veil)
        base = Image.alpha_composite(base, radial_layer(size, (int(w * .78), int(h * .58)), (int(w * .82), int(h * .53)), (210, 143, 54), 57))
    else:
        base = Image.new("RGBA", size, (241, 235, 223, 255))
        gradient = Image.new("RGBA", size)
        px = gradient.load()
        for y in range(h):
            t = y / h
            c = (int(250 - 18*t), int(246 - 16*t), int(237 - 15*t), 255)
            for x in range(w):
                px[x, y] = c
        base = gradient
        base = Image.alpha_composite(base, radial_layer(size, (int(w * .82), int(h * .56)), (int(w * .79), int(h * .49)), (217, 172, 95), 89))
    return base


def draw_brand(canvas, size, theme):
    w, _ = size
    iphone = w == 1284
    margin = 94 if iphone else 132
    top = 90 if iphone else 92
    icon_size = 72 if iphone else 78
    mark = Image.open(ICON).convert("RGBA").resize((icon_size, icon_size), Image.Resampling.LANCZOS)
    canvas.alpha_composite(mark, (margin, top))
    d = ImageDraw.Draw(canvas)
    color = IVORY if theme == "dark" else INK
    d.text((margin + icon_size + 22, top + 12), "DUELO BÍBLICO", font=font(34 if iphone else 40, 2), fill=color)
    d.line((margin, top + icon_size + 37, w - margin, top + icon_size + 37), fill=(*color[:3], 75), width=2)


def draw_copy(canvas, size, lines, subtitle, theme):
    w, _ = size
    iphone = w == 1284
    margin = 94 if iphone else 132
    first_y = 248 if iphone else 230
    title_size = 112 if iphone else 145
    line_height = 123 if iphone else 157
    d = ImageDraw.Draw(canvas)
    primary = IVORY if theme == "dark" else INK
    accent = GOLD if theme == "dark" else (158, 102, 30)
    for i, line in enumerate(lines):
        candidate = title_size
        while d.textbbox((0, 0), line, font=font(candidate))[2] > w - 2 * margin:
            candidate -= 2
        d.text((margin, first_y + i * line_height), line, font=font(candidate), fill=primary if i == 0 else accent)
    subtitle_y = first_y + line_height * 2 + (27 if iphone else 29)
    max_width = w - 2 * margin
    support_size = 37 if iphone else 49
    while d.textbbox((0, 0), subtitle, font=font(support_size, 5))[2] > max_width:
        support_size -= 1
    support_color = (224, 230, 237) if theme == "dark" else (70, 84, 101)
    d.text((margin + 3, subtitle_y), subtitle, font=font(support_size, 5), fill=support_color)
    d.rounded_rectangle((margin, subtitle_y + (80 if iphone else 92), margin + (104 if iphone else 126), subtitle_y + (87 if iphone else 100)), radius=3, fill=accent)


def decorate(canvas, size, theme, index):
    w, h = size
    d = ImageDraw.Draw(canvas)
    if index == 2:
        # A quiet clock arc behind the device, with no decoration over the app UI.
        box = (int(w*.01), int(h*.35), int(w*.99), int(h*.9))
        d.arc(box, 201, 338, fill=(*GOLD, 70), width=5)
    if index == 3:
        for x, y, length, angle in [(.08,.38,38,30),(.91,.42,29,-30),(.11,.76,31,-19),(.90,.82,43,35)]:
            x0, y0 = int(x*w), int(y*h)
            x1 = x0 + int(length*math.cos(math.radians(angle)))
            y1 = y0 + int(length*math.sin(math.radians(angle)))
            d.line((x0,y0,x1,y1), fill=(*GOLD, 130), width=5)
    if index == 4:
        quote_font = font(470 if w == 1284 else 610, 0)
        d.text((int(w*.72), int(h*.27)), "“", font=quote_font, fill=(196, 154, 82, 32))


def device(canvas, screenshot, size, theme, index):
    w, h = size
    iphone = w == 1284
    screen_width = 980 if iphone else 1616
    top = 810 if iphone else 795
    bezel = 17 if iphone else 23
    radius = 103 if iphone else 83
    screen = Image.open(screenshot).convert("RGBA")
    if iphone and index in (0, 1):
        screen = screen.crop((0, 200 if index == 0 else 250, screen.width, screen.height))
    if not iphone:
        # The iPad UI has generous side margins. This is an honest, enlarged
        # editorial crop of the captured iPad screen, not a rebuilt interface.
        crop_top = (350, 100, 0, 180, 0)[index]
        screen = screen.crop((380, crop_top, 1684, crop_top + 1500))
    screen_height = round(screen.height * screen_width / screen.width)
    screen = screen.resize((screen_width, screen_height), Image.Resampling.LANCZOS)
    frame_width = screen_width + bezel * 2
    frame_height = screen_height + bezel * 2
    x = (w - frame_width) // 2

    # Shadow and metallic double edge; all decoration stays outside the screenshot.
    shadow = Image.new("RGBA", size)
    sd = ImageDraw.Draw(shadow)
    sd.rounded_rectangle((x-12, top+22, x+frame_width+12, top+frame_height+40), radius=radius+10, fill=(0,0,0,160))
    shadow = shadow.filter(ImageFilter.GaussianBlur(55 if iphone else 69))
    canvas.alpha_composite(shadow)

    frame = Image.new("RGBA", (frame_width, frame_height), (0,0,0,0))
    fd = ImageDraw.Draw(frame)
    edge = (174, 153, 111, 255) if theme == "dark" else (112, 101, 83, 255)
    fd.rounded_rectangle((0,0,frame_width-1,frame_height-1), radius=radius, fill=(23,27,35,255), outline=edge, width=4)
    fd.rounded_rectangle((5,5,frame_width-6,frame_height-6), radius=radius-4, outline=(81,91,104,255), width=3)
    mask = Image.new("L", (screen_width, screen_height), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,screen_width-1,screen_height-1), radius=radius-bezel, fill=255)
    frame.paste(screen, (bezel,bezel), mask)
    canvas.alpha_composite(frame, (x,top))


def main():
    for device_name, size in (("iphone-6.5", (1284, 2778)), ("ipad-13", (2064, 2752))):
        destination = OUTPUT / device_name
        destination.mkdir(parents=True, exist_ok=True)
        for index, (name, headline, subtitle, theme) in enumerate(CARDS):
            canvas = background(size, theme, index)
            decorate(canvas, size, theme, index)
            draw_brand(canvas, size, theme)
            draw_copy(canvas, size, headline, subtitle, theme)
            device(canvas, SOURCE / device_name / f"{name}.png", size, theme, index)
            output = destination / f"{name}.png"
            canvas.convert("RGB").save(output, "PNG", optimize=True)
            print(output)


if __name__ == "__main__":
    main()
