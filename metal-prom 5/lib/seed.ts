import { type Row } from "./model";
export function catalog() {
  const rows: Row[] = [];
  function add(kind: string, names: string[], extra: Row = {}) {
    names.forEach((name, i) =>
      rows.push({ kind, name, id: kind + i, ...extra }),
    );
  }
  add(
    "product",
    "Profnastil C21 GOST|Profnastil C10 GOST|Profnastil A10|Metallocherepitsa Banga|Metal Siding|Korablevnaya doska|Evrovagonka|Blok-Haus|Evroshtaket|Profil 60x27|Kantovka|Metall list|Aksessuarlar".split(
      "|",
    ),
  );
  add(
    "machine",
    "Profnastil C21|Profnastil C10/A10|Metallocherepitsa Banga|Metal Siding|Evrovagonka|Blok-Haus|Evroshtaket|Bukish stanogi|Profil 60x27|3D kesish stanogi".split(
      "|",
    ),
    { status: "idle" },
  );
  add(
    "thickness",
    "0.30 0.33 0.35 0.40 0.45 0.50 0.55 0.60 0.70 0.80".split(" "),
  );
  [
    "3020 c1121c red",
    "3011 781f19 wine",
    "6005 0f4336 forest",
    "6002 325928 green",
    "5005 005387 blue",
    "5015 007cb0 sky",
    "7024 474a51 graphite",
    "7004 989ea1 grey",
    "9006 a5a5a5 silver",
    "9005 0e0e10 black",
    "9003 f4f4f4 white",
    "1028 ff9b00 gold",
    "8017 45322e chocolate",
    "6020 37422f forest",
    "zinc bcc5cb zinc",
  ].forEach((s) => {
    const [code, hex, description] = s.split(" ");
    rows.push({
      id: "ral" + code,
      kind: "color",
      name: code === "zinc" ? code : "RAL " + code,
      hex: "#" + hex,
      description,
    });
  });
  for (const type of ["cash", "bank"])
    for (const currency of ["UZS", "USD"])
      rows.push({
        kind: "account",
        id: type + currency,
        name: type,
        type,
        currency,
      });
  return rows;
}
