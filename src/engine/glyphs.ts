// An original 5x7 bitmap font, as data, for the 3D scenes and scroll mode's first page: the profile
// banner's hand-made glyphs (scripts/portfolio.py in NecmiKural/NecmiKural), extended to the rest
// of the alphabet, digits and punctuation in the same style. Each glyph
// is seven rows, top to bottom, one base-32 digit per row; of a row's five bits, 16 is the
// leftmost column. Unknown characters draw as "?".
export const GLYPHS: Record<string, string> = {
  A: "ehhvhhh", B: "uhhuhhu", C: "ehggghe", D: "sihhhis", E: "vgguggv", F: "vgguggg",
  G: "ehgnhhe", H: "hhhvhhh", I: "e44444e", J: "72222ic", K: "hikokih", L: "ggggggv",
  M: "hrllhhh", N: "hhpljhh", O: "ehhhhhe", P: "uhhuggg", Q: "ehhhlid", R: "uhhukih",
  S: "fgge11u", T: "v444444", U: "hhhhhhe", V: "hhhhha4", W: "hhhllla", X: "hha4ahh",
  Y: "hhha444", Z: "v1248gv",
  "0": "ehhlhhe", "1": "4c4444e", "2": "eh1248v", "3": "v2421he", "4": "26aiv22",
  "5": "vgu11he", "6": "68guhhe", "7": "v124888", "8": "ehhehhe", "9": "ehhf12c",
  " ": "0000000", "-": "000v000", ".": "00000cc", "/": "01248g0", ":": "0cc0cc0",
  "(": "2488842", ")": "8422248", "+": "044v440", "?": "eh12404",
};
