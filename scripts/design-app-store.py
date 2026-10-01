from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "artifacts" / "app-store"
RAW = ROOT / "raw"
READY = ROOT / "ready"
FONT_DIR = Path("/System/Library/Fonts/Supplemental")
GOLD = (245, 199, 107)
WHITE = (247, 249, 252)
MUTED = (178, 192, 211)

COPY = {
    "01-home": ("A Bíblia\nem jogo", "Partidas rápidas para jogar sozinho ou em grupo."),
    "02-setup": ("Seu duelo,\nsuas regras", "Escolha 5, 10 ou 20 perguntas e o nível de dificuldade."),
    "03-game": ("Cada resposta\nconta", "Perguntas bíblicas com tempo e pontuação."),
    "04-result": ("Aprenda a cada\npartida", "Veja seus acertos e revise as respostas."),
    "05-verse": ("Uma palavra\npor dia", "Leia e compartilhe um versículo."),
}


def font(name, size):
    return ImageFont.truetype(str(FONT_DIR / name), size)


def wrap(draw, text, max_width, selected_font):
    lines = []
    for paragraph in text.split("\n"):
        words = paragraph.split()
        line = ""
        for word in words:
            candidate = (line + " " + word).strip()
            if line and draw.textbbox((0, 0), candidate, font=selected_font)[2] > max_width:
                lines.append(line)
                line = word
            else:
                line = candidate
        lines.append(line)
    return lines


def make_ipad(raw_file, destination, number):
    image = Image.open(raw_file).convert("RGB")
    draw = ImageDraw.Draw(image)
    icon = Image.open(Path(__file__).resolve().parents[1] / "assets/images/appicon-ios.png").convert("RGB")
    icon = icon.resize((104, 104), Image.Resampling.LANCZOS)
    image.paste(icon, (92, 150))
    draw.text((92, 286), "DUELO", font=font("Arial Bold.ttf", 30), fill=GOLD)
    draw.text((92, 326), "BÍBLICO", font=font("Arial Bold.ttf", 30), fill=GOLD)

    title, subtitle = COPY[raw_file.stem]
    title_font = font("Arial Bold.ttf", 54)
    title_lines = wrap(draw, title, 290, title_font)
    y = 700
    for line in title_lines:
        draw.text((92, y), line, font=title_font, fill=WHITE)
        y += 67
    draw.rounded_rectangle((92, y + 28, 234, y + 37), radius=4, fill=GOLD)

    draw.rounded_rectangle((1686, 950, 1982, 1540), radius=32, fill=(24, 38, 62), outline=(55, 80, 113), width=3)
    draw.text((1720, 1004), f"{number:02d} / 05", font=font("Arial Bold.ttf", 34), fill=GOLD)
    small_font = font("Arial.ttf", 30)
    line_y = 1120
    for line in wrap(draw, subtitle, 218, small_font):
        draw.text((1720, line_y), line, font=small_font, fill=WHITE)
        line_y += 43

    draw.text((92, 2470), "JOGUE  •  APRENDA", font=font("Arial Bold.ttf", 22), fill=MUTED)
    draw.text((1720, 2470), f"{number:02d} / 05", font=font("Arial Bold.ttf", 25), fill=GOLD)
    image.save(destination, format="PNG", optimize=True)


def main():
    for device in ("iphone-6.5", "ipad-13"):
        output = READY / device
        output.mkdir(parents=True, exist_ok=True)
        for number, raw_file in enumerate(sorted((RAW / device).glob("*.png")), 1):
            destination = output / raw_file.name
            if device == "ipad-13":
                make_ipad(raw_file, destination, number)
            else:
                Image.open(raw_file).convert("RGB").save(destination, format="PNG", optimize=True)
            image = Image.open(destination)
            print(destination, image.size, image.mode)


if __name__ == "__main__":
    main()
