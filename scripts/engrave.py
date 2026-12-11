import sys
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import gaussian_filter

SIZE = (2000, 1250)
PAPER = np.array([247, 240, 223], dtype=float)
PEN = np.array([62, 45, 28], dtype=float)


def hatch(shade, angle, period, bend):
    h, w = shade.shape
    y, x = np.mgrid[0:h, 0:w]
    soft = gaussian_filter(shade, 9)
    across = x * np.sin(angle) + y * np.cos(angle)
    along = x * np.cos(angle) - y * np.sin(angle)
    phase = (across + bend * soft + 1.4 * np.sin(along / 61) + 0.8 * np.sin(along / 23)) / period
    distance = np.abs((phase % 1) - 0.5) * 2
    return lambda weight: np.clip((weight - distance) * period / 2.2 + 0.5, 0, 1) * (weight > 0.03)


def outline(luma):
    fine, coarse = gaussian_filter(luma, 1.3), gaussian_filter(luma, 2.4)
    return np.clip(-(fine - 0.985 * coarse - 0.006) * 34, 0, 1) * np.clip((coarse - fine) * 60, 0, 1)


def engrave(source, target):
    image = ImageOps.fit(Image.open(source).convert("L"), SIZE, Image.Resampling.LANCZOS)
    image = ImageOps.autocontrast(image, cutoff=1)
    luma = np.asarray(image, dtype=float) / 255
    local = gaussian_filter(luma, 70)
    luma = np.clip(luma + 0.35 * (luma - local), 0, 1)
    shade = np.clip(1 - gaussian_filter(luma, 1.6), 0, 1)
    tone = np.clip((shade - 0.12) / 0.88, 0, 1) ** 1.15
    ink = hatch(tone, 0.06, 7.5, 16)(tone * 0.86)
    ink = np.maximum(ink, hatch(tone, 0.95, 8.5, -12)(np.clip((tone - 0.5) * 1.3, 0, 0.6)))
    ink = np.maximum(ink, outline(luma))
    grain = gaussian_filter(np.random.default_rng(7).normal(size=luma.shape), 1.1)
    ink = np.clip(ink * (0.92 + grain * 0.5), 0, 1)
    blend = ink[..., None]
    pixels = PAPER * (1 - blend) + PEN * blend
    Image.fromarray(pixels.astype("uint8")).save(target, quality=48, method=6)


engrave(sys.argv[1], sys.argv[2])
