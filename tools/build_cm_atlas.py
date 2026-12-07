"""Build data/cm-atlas.json: the critical-materials periodic table, the US import-reliance chart and the non-element materials.

Run:  python3 tools/build_cm_atlas.py
Edit the dicts below when a list or a source is updated; every block names its source.

Sources
  USGS 2025 final List of Critical Minerals (Federal Register, 7 Nov 2025): 60 minerals.
  USGS Mineral Commodity Summaries 2026, Figure 2 (net import reliance 2025, leading import sources 2021-24).
  DOE Critical Materials Assessment (July 2023): classifications named in the report text; per-material scores were not readable.
  DOE 'What are critical minerals and materials' page: DOE list amended May 2025 (metallurgical coal) and October 2026 (helium).
  China licensing: MOFCOM measures as reported (see data/minerals-analysis.json controls).
"""
import json, os

SYM = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og".split()
NAME = "Hydrogen,Helium,Lithium,Beryllium,Boron,Carbon,Nitrogen,Oxygen,Fluorine,Neon,Sodium,Magnesium,Aluminum,Silicon,Phosphorus,Sulfur,Chlorine,Argon,Potassium,Calcium,Scandium,Titanium,Vanadium,Chromium,Manganese,Iron,Cobalt,Nickel,Copper,Zinc,Gallium,Germanium,Arsenic,Selenium,Bromine,Krypton,Rubidium,Strontium,Yttrium,Zirconium,Niobium,Molybdenum,Technetium,Ruthenium,Rhodium,Palladium,Silver,Cadmium,Indium,Tin,Antimony,Tellurium,Iodine,Xenon,Cesium,Barium,Lanthanum,Cerium,Praseodymium,Neodymium,Promethium,Samarium,Europium,Gadolinium,Terbium,Dysprosium,Holmium,Erbium,Thulium,Ytterbium,Lutetium,Hafnium,Tantalum,Tungsten,Rhenium,Osmium,Iridium,Platinum,Gold,Mercury,Thallium,Lead,Bismuth,Polonium,Astatine,Radon,Francium,Radium,Actinium,Thorium,Protactinium,Uranium,Neptunium,Plutonium,Americium,Curium,Berkelium,Californium,Einsteinium,Fermium,Mendelevium,Nobelium,Lawrencium,Rutherfordium,Dubnium,Seaborgium,Bohrium,Hassium,Meitnerium,Darmstadtium,Roentgenium,Copernicium,Nihonium,Flerovium,Moscovium,Livermorium,Tennessine,Oganesson".split(",")
assert len(SYM) == len(NAME) == 118

def pos(z):
    s = SYM[z - 1]
    if z == 1: return 1, 1
    if z == 2: return 1, 18
    if 3 <= z <= 4: return 2, z - 2
    if 5 <= z <= 10: return 2, z + 8
    if 11 <= z <= 12: return 3, z - 10
    if 13 <= z <= 18: return 3, z
    if 19 <= z <= 36: return 4, z - 18
    if 37 <= z <= 54: return 5, z - 36
    if 55 <= z <= 56: return 6, z - 54
    if 57 <= z <= 71: return 9, z - 54          # La..Lu -> cols 3..17
    if 72 <= z <= 86: return 6, z - 68
    if 87 <= z <= 88: return 7, z - 86
    if 89 <= z <= 103: return 10, z - 86        # Ac..Lr -> cols 3..17
    return 7, z - 100                           # Rf..Og -> cols 4..18

# USGS 2025 list, mapped to element symbols (the other entries are not single elements)
USGS_EL = "Al Sb As Be Bi B Ce Cs Cr Co Cu Dy Er Eu Gd Ga Ge C Hf Ho In Ir La Pb Li Lu Mg Mn Nd Ni Nb Pd Pt Pr Re Rh Rb Ru Sm Sc Si Ag Ta Te Tb Tm Sn Ti W U V Yb Y Zn Zr".split()
USGS_OTHER = ["barite", "fluorspar", "metallurgical coal", "phosphate", "potash"]
assert len(USGS_EL) + len(USGS_OTHER) == 60, len(USGS_EL)
ADDED_2025 = {"B", "Cu", "Pb", "Re", "Si", "Ag", "U"}  # plus metallurgical coal, phosphate, potash (non-element)

# DOE 2023 (July 2023), classifications named in the report text. short term 2020-2025, medium term 2025-2035.
DOE_SHORT = {"Dy": "critical", "Tb": "critical", "Nd": "critical", "Ga": "critical", "Ir": "critical", "Co": "critical", "C": "critical",
             "Li": "near", "U": "near", "Ni": "near", "Mg": "near", "Pr": "near", "Pt": "near", "F": "near",
             "Al": "not", "Cu": "not", "Si": "not", "Rh": "screened", "Pd": "screened"}
DOE_MED = {"Li": "critical", "Ni": "critical", "Mg": "critical", "Pr": "critical", "Pt": "critical", "Al": "near", "Cu": "near", "Si": "near", "Rh": "screened", "Pd": "screened"}
DOE_ASSESSED_UNCLASSIFIED = {"B", "Ge", "In", "La", "Mn", "Na", "P", "S", "Sr", "Te", "Ti", "V", "Y", "Zn", "Zr", "Fe"}

# China export licensing: licensed = in force (April 2025 seven rare earths, plus Ga, Ge, Sb, graphite, W);
# added = October 2025 additions, suspended to 10 Jan 2027 (MOFCOM Announcement 2026 No. 58)
CHINA_LICENSED = {"Ga", "Ge", "Sb", "C", "W", "Sm", "Gd", "Tb", "Dy", "Lu", "Sc", "Y"}
CHINA_ADDED = {"Ho", "Er", "Tm", "Eu", "Yb"}

FAMILY = {}
for s in "Sc Y La Ce Pr Nd Sm Eu Gd Tb Dy Ho Er Tm Yb Lu".split(): FAMILY[s] = "re"
for s in "Ru Rh Pd Ir Pt".split(): FAMILY[s] = "pgm"
for s in "Li Co Ni Mn C V U".split(): FAMILY[s] = "bat"
for s in "Ga Ge In Sb Bi Te Re Hf Nb Ta W Be Cs Rb".split(): FAMILY[s] = "min"
for s in "Al Mg Ti Cr Zr Zn Cu Sn Pb Ag".split(): FAMILY[s] = "str"
for s in "Si B As".split(): FAMILY[s] = "non"
FAMILIES = {"re": "Rare earths", "pgm": "Platinum group", "bat": "Battery and energy metals", "min": "Minor and strategic metals", "str": "Structural and base metals", "non": "Semiconductors and nonmetals"}

# USGS MCS 2026 Figure 2: 2025 net import reliance (% of apparent consumption) and leading import sources 2021-24.
# nir: number; lt: '>' or '<' qualifier shown on the figure.  (symbol or label, nir, qualifier, [sources])
NIR_ELEMENT = {
 "As": (100, "", ["China (incl. Hong Kong)", "Malaysia", "Morocco"]),
 "Cs": (100, "", ["China", "Germany"]),
 "Ga": (100, "", ["Canada", "Japan", "China", "Germany"]),
 "C": (100, "", ["China", "Canada", "Mozambique", "Mexico"]),     # natural graphite
 "In": (100, "", ["Republic of Korea", "Japan", "China", "Canada"]),
 "Mn": (100, "", ["Gabon", "South Africa", "Malaysia", "Australia"]),
 "Nb": (100, "", ["Brazil", "Canada"]),
 "Rb": (100, "", ["China", "Germany", "Russia"]),
 "Sc": (100, "", ["Japan", "China"]),
 "Ta": (100, "", ["China", "Australia", "Germany", "Indonesia"]),
 "Y": (100, "", ["China", "Germany", "Austria", "Republic of Korea"]),
 "Bi": (92, "", ["China", "Republic of Korea", "Germany"]),
 "Sb": (91, "", ["China", "Belgium", "Thailand", "India"]),
 "Pt": (89, "", ["South Africa", "Belgium", "Germany", "Italy"]),
 "Cr": (79, "", ["South Africa", "Kazakhstan", "Finland", "Canada"]),
 "Co": (79, "", ["Norway", "Finland", "Canada", "Japan"]),
 "Ag": (77, "", ["Mexico", "Canada", "Chile", "Turkey"]),
 "Sn": (77, "", ["Peru", "Bolivia", "Indonesia", "Brazil"]),
 "Re": (75, "", ["Chile", "Canada", "Germany", "Poland"]),
 "Mg": (75, ">", ["Israel", "Canada", "Turkey", "Czechia"]),
 "Zn": (73, "", ["Canada", "Mexico", "Peru", "Republic of Korea"]),
 "Al": (60, "", ["Canada", "United Arab Emirates", "Bahrain", "China"]),
 "Cu": (57, "", ["Chile", "Canada", "Peru", "Mexico"]),
 "Pd": (57, "", ["South Africa", "Russia", "Belgium", "Canada"]),
 "Ge": (50, ">", ["Belgium", "China", "Canada", "Germany"]),
 "Li": (50, ">", ["Chile", "Argentina"]),
 "Si": (50, ">", ["Brazil", "Canada", "Russia", "Malaysia"]),
 "W": (50, ">", ["China", "Germany", "Bolivia", "Vietnam"]),
 "Ni": (41, "", ["Canada", "Norway", "Australia", "Brazil"]),
 "V": (41, "", ["Canada", "Brazil", "South Africa", "Austria"]),
 "Te": (25, ">", ["Canada", "Philippines", "Japan", "Germany"]),
 "Zr": (25, "<", ["South Africa", "Australia", "Senegal"]),       # ores and concentrates
 "Pb": (33, "", ["Canada", "Republic of Korea", "Mexico", "Australia"]),
 "Ti": (100, "", ["Japan", "Saudi Arabia", "Kazakhstan"]),        # titanium sponge; concentrates 88%
}
NIR_NOTE = {"C": "natural graphite", "Ti": "titanium sponge (mineral concentrates: 88%)", "Zr": "ores and concentrates", "Pb": "refined", "Zn": "refined", "Cu": "refined", "Sn": "refined",
            "Mg": "magnesium metal", "Si": "silicon metal and ferrosilicon", "Ag": "silver", "Be": "net exporter (USGS)", "B": "net exporter (USGS)", "Hf": "not enough data (USGS)"}
RE_GROUP = (67, "", ["China", "Malaysia", "Estonia", "Japan"])  # rare earths (compounds and metals), applies to La-Lu light/heavy except Sc, Y
RE_SYMS = "La Ce Pr Nd Sm Eu Gd Tb Dy Ho Er Tm Yb Lu".split()

USES = {
 "Li": "Rechargeable batteries, grid storage, ceramics.", "Be": "Aerospace and defense alloys, X-ray windows.", "B": "Hardening steel and glass, nuclear control rods.",
 "C": "Graphite: battery anodes, steelmaking, refractories, nuclear moderators.", "Mg": "Lightweight alloys, aluminum alloying, steelmaking.",
 "Al": "Nearly every sector: packaging, aerospace, transport, power lines.", "Si": "Semiconductors, solar cells, alloys.", "Ti": "Aerospace and medical alloys, pigment.",
 "V": "Steel strengthening, flow batteries.", "Cr": "Stainless steel, superalloys.", "Mn": "Steelmaking, battery cathodes.", "Co": "Battery cathodes, superalloys, magnets.",
 "Ni": "Stainless steel, battery cathodes, alloys.", "Cu": "Wiring, grids, motors, electronics.", "Zn": "Galvanizing steel, alloys.", "Ga": "Chips, LEDs, radar, defense electronics.",
 "Ge": "Fiber optics, infrared optics, space solar cells.", "As": "Semiconductors (gallium arsenide).", "Rb": "Specialty glass, atomic clocks, research.",
 "Y": "Phosphors, ceramics, coatings, lasers.", "Zr": "Nuclear cladding, ceramics, chemicals.", "Nb": "High-strength steel, superconducting magnets.", "Sc": "Aluminum-scandium alloys, solid-oxide fuel cells.",
 "Ru": "Electronics, chemical catalysts.", "Rh": "Catalytic converters.", "Pd": "Catalytic converters, electronics.", "Ag": "Solar cells, electronics, brazing.", "In": "Touchscreens, semiconductors, solders.",
 "Sn": "Solder for electronics, coatings.", "Sb": "Flame retardants, lead-acid batteries, ammunition.", "Te": "Thin-film solar cells, thermoelectrics.", "Cs": "Drilling fluids, atomic clocks, research.",
 "La": "Refining catalysts, optics, nickel-metal-hydride batteries.", "Ce": "Catalytic converters, glass polishing, metallurgy.", "Pr": "High-performance magnets (with neodymium), alloys.",
 "Nd": "Permanent magnets for EV motors, wind turbines, electronics.", "Sm": "Samarium-cobalt magnets for defense and aerospace.", "Eu": "Phosphors, lasers, nuclear control.",
 "Gd": "MRI contrast, magnets, nuclear.", "Tb": "Heat-resistant magnets, phosphors.", "Dy": "Heat-resistant magnets, nuclear control rods, lasers.", "Ho": "Strong magnets, lasers, nuclear.",
 "Er": "Fiber-optic amplifiers, lasers.", "Tm": "Portable X-ray sources, lasers.", "Yb": "Fiber lasers, atomic clocks, alloys.", "Lu": "Medical imaging scintillators, catalysts.",
 "Hf": "Nuclear control rods, superalloys, chip insulators.", "Ta": "Capacitors for electronics, superalloys.", "W": "Cutting tools, armor-piercing ammunition, electronics.",
 "Re": "Jet-engine superalloys, catalysts.", "Ir": "Hydrogen electrolyzers, spark plugs, crucibles.", "Pt": "Catalysts, fuel cells, electrolyzers.", "Pb": "Batteries, radiation shielding.",
 "Bi": "Non-toxic alloys, pharmaceuticals, atomic research.", "U": "Nuclear fuel.", "F": "Battery electrolytes and fluoropolymers (fluorspar is the ore).",
}

def build_elements():
    out = []
    for z in range(1, 119):
        s, n = SYM[z - 1], NAME[z - 1]
        r, c = pos(z)
        e = {"z": z, "sym": s, "name": n, "row": r, "col": c}
        e["usgs"] = s in USGS_EL
        if e["usgs"] and s in ADDED_2025: e["usgs_new"] = True
        if s in DOE_SHORT: e["doe_short"] = DOE_SHORT[s]
        if s in DOE_MED: e["doe_med"] = DOE_MED[s]
        if s in DOE_ASSESSED_UNCLASSIFIED: e["doe_assessed"] = True
        if s in CHINA_LICENSED: e["china"] = "licensed"
        elif s in CHINA_ADDED: e["china"] = "added"
        if s in FAMILY: e["family"] = FAMILY[s]
        if s in USES: e["uses"] = USES[s]
        src = NIR_ELEMENT.get(s) or (RE_GROUP if s in RE_SYMS else None)
        if src:
            e["nir"], e["nir_q"], e["sources"] = src[0], src[1], src[2]
            if s in NIR_NOTE: e["nir_note"] = NIR_NOTE[s]
            if s in RE_SYMS: e["nir_note"] = "rare earths (compounds and metals), reported as a group"
        elif s in NIR_NOTE: e["nir_note"] = NIR_NOTE[s]
        out.append(e)
    return out

# Figure 2 rows used by the big chart: (label, nir, qualifier, sources, usgs_critical?)
CHART = [
 ("Arsenic", 100, "", ["China (incl. Hong Kong)", "Malaysia", "Morocco"], True), ("Cesium", 100, "", ["China", "Germany"], True),
 ("Fluorspar", 100, "", ["Mexico", "Vietnam", "China", "South Africa"], True), ("Gallium", 100, "", ["Canada", "Japan", "China", "Germany"], True),
 ("Graphite (natural)", 100, "", ["China", "Canada", "Mozambique", "Mexico"], True), ("Indium", 100, "", ["Republic of Korea", "Japan", "China", "Canada"], True),
 ("Manganese", 100, "", ["Gabon", "South Africa", "Malaysia", "Australia"], True), ("Niobium", 100, "", ["Brazil", "Canada"], True),
 ("Rubidium", 100, "", ["China", "Germany", "Russia"], True), ("Scandium", 100, "", ["Japan", "China"], True),
 ("Tantalum", 100, "", ["China", "Australia", "Germany", "Indonesia"], True), ("Yttrium", 100, "", ["China", "Germany", "Austria", "Republic of Korea"], True),
 ("Titanium sponge", 100, "", ["Japan", "Saudi Arabia", "Kazakhstan"], False),
 ("Asbestos", 100, "", ["Brazil"], False), ("Mica (sheet)", 100, "", ["China", "Vietnam", "Brazil", "India"], False), ("Strontium", 100, "", ["Mexico", "Germany", "China"], False),
 ("Bismuth", 92, "", ["China", "Republic of Korea", "Germany"], True), ("Potash", 92, "", ["Canada", "Russia", "Israel"], True),
 ("Antimony", 91, "", ["China", "Belgium", "Thailand", "India"], True), ("Platinum", 89, "", ["South Africa", "Belgium", "Germany", "Italy"], True),
 ("Titanium mineral concentrates", 88, "", ["South Africa", "Canada", "Madagascar", "Mozambique"], True),
 ("Chromium", 79, "", ["South Africa", "Kazakhstan", "Finland", "Canada"], True), ("Cobalt", 79, "", ["Norway", "Finland", "Canada", "Japan"], True),
 ("Silver", 77, "", ["Mexico", "Canada", "Chile", "Turkey"], True), ("Tin (refined)", 77, "", ["Peru", "Bolivia", "Indonesia", "Brazil"], True),
 ("Rhenium", 75, "", ["Chile", "Canada", "Germany", "Poland"], True), ("Barite", 75, ">", ["India", "China", "Morocco", "Mexico"], True),
 ("Bauxite", 75, ">", ["Jamaica", "Turkey", "Guyana", "Australia"], False), ("Magnesium metal", 75, ">", ["Israel", "Canada", "Turkey", "Czechia"], True),
 ("Abrasives (silicon carbide)", 74, "", ["China", "Brazil"], False), ("Zinc (refined)", 73, "", ["Canada", "Mexico", "Peru", "Republic of Korea"], True),
 ("Alumina", 71, "", ["Brazil", "Jamaica", "Australia", "Canada"], False),
 ("Rare earths (compounds and metals)", 67, "", ["China", "Malaysia", "Estonia", "Japan"], True),
 ("Aluminum", 60, "", ["Canada", "United Arab Emirates", "Bahrain", "China"], True), ("Magnesium compounds", 59, "", ["China", "Brazil", "Canada", "Israel"], False),
 ("Copper (refined)", 57, "", ["Chile", "Canada", "Peru", "Mexico"], True), ("Palladium", 57, "", ["South Africa", "Russia", "Belgium", "Canada"], True),
 ("Germanium", 50, ">", ["Belgium", "China", "Canada", "Germany"], True), ("Lithium", 50, ">", ["Chile", "Argentina"], True),
 ("Silicon (metal and ferrosilicon)", 50, ">", ["Brazil", "Canada", "Russia", "Malaysia"], True), ("Tungsten", 50, ">", ["China", "Germany", "Bolivia", "Vietnam"], True),
 ("Nickel", 41, "", ["Canada", "Norway", "Australia", "Brazil"], True), ("Vanadium", 41, "", ["Canada", "Brazil", "South Africa", "Austria"], True),
 ("Lead (refined)", 33, "", ["Canada", "Republic of Korea", "Mexico", "Australia"], True),
 ("Tellurium", 25, ">", ["Canada", "Philippines", "Japan", "Germany"], True), ("Zirconium (ores and concentrates)", 25, "<", ["South Africa", "Australia", "Senegal"], True),
]

# Beyond the elements: ores, alloys, products, compounds, energy and industrial minerals.
OTHERS = [
 # group, name, role, nir, q, sources, usgs, doe, note
 ("Ores and concentrates", "Bauxite", "The ore for aluminum.", 75, ">", ["Jamaica", "Turkey", "Guyana", "Australia"], False, "", "Aluminum itself is on the USGS list."),
 ("Ores and concentrates", "Alumina", "Refined bauxite; the feed for aluminum smelters.", 71, "", ["Brazil", "Jamaica", "Australia", "Canada"], False, "", ""),
 ("Ores and concentrates", "Titanium mineral concentrates", "Ilmenite and rutile; feed for titanium metal and pigment.", 88, "", ["South Africa", "Canada", "Madagascar", "Mozambique"], False, "", "Titanium is on the USGS list."),
 ("Ores and concentrates", "Zirconium ores and concentrates", "Zircon sands; feed for nuclear cladding and ceramics.", 25, "<", ["South Africa", "Australia", "Senegal"], False, "", "Zirconium is on the USGS list."),
 ("Ores and concentrates", "Rare earth mineral concentrates", "Monazite and bastnasite concentrate, before separation.", None, "", [], False, "", "USGS lists the US as a net exporter of rare earth mineral concentrates. The shortfall is in separated oxides, metals and magnets."),
 ("Ores and concentrates", "Fluorspar", "Calcium fluoride ore; feed for fluorochemicals and battery electrolytes.", 100, "", ["Mexico", "Vietnam", "China", "South Africa"], True, "", ""),
 ("Ores and concentrates", "Barite", "Drilling fluid weighting agent and medical imaging.", 75, ">", ["India", "China", "Morocco", "Mexico"], True, "", ""),
 ("Ores and concentrates", "Tungsten and antimony ores", "Concentrates shipped to smelters, tracked separately from the metals.", None, "", [], False, "", "See the Comtrade section below for US imports of tungsten and antimony ores."),
 ("Metals and alloys", "Titanium sponge", "The first metal form of titanium, made from concentrates.", 100, "", ["Japan", "Saudi Arabia", "Kazakhstan"], False, "", ""),
 ("Metals and alloys", "Magnesium metal", "Lightweight alloys and aluminum alloying.", 75, ">", ["Israel", "Canada", "Turkey", "Czechia"], True, "near", "DOE: near-critical short term, critical medium term."),
 ("Metals and alloys", "Silicon metal and ferrosilicon", "Chip-grade silicon feedstock, solar and steel alloying.", 50, ">", ["Brazil", "Canada", "Russia", "Malaysia"], True, "", ""),
 ("Metals and alloys", "Electrical steel", "Grain-oriented steel for transformers and motors.", None, "", [], False, "near", "DOE: near-critical in both time frames. Not on the USGS list."),
 ("Metals and alloys", "Permanent magnets (NdFeB, SmCo)", "Where rare earths, cobalt and boron become motors and turbines.", None, "", [], False, "", "China's share of US magnet imports is shown from UN Comtrade below."),
 ("Metals and alloys", "Superalloys (nickel, cobalt, rhenium)", "Jet-engine and turbine blades.", None, "", [], False, "", "Rhenium is 75% import-reliant and cobalt 79% (USGS)."),
 ("Metals and alloys", "Cemented carbide (tungsten carbide)", "Cutting and drilling tools, armor-piercing rounds.", None, "", [], False, "", "Tungsten is more than 50% import-reliant; China is the first-listed source (USGS)."),
 ("Compounds and intermediates", "Rare earth compounds and metals", "Separated oxides and metals, the step before magnets.", 67, "", ["China", "Malaysia", "Estonia", "Japan"], True, "", ""),
 ("Compounds and intermediates", "Cobalt hydroxide and mixed hydroxide (MHP)", "Crude intermediates from Congo and Indonesia, refined mainly in China.", None, "", [], False, "", "Congo's cobalt exports are suspended since 30 November 2026."),
 ("Compounds and intermediates", "Lithium carbonate and hydroxide", "Battery-grade chemicals made from brine or spodumene.", 50, ">", ["Chile", "Argentina"], True, "", "Lithium is the metal figure from USGS."),
 ("Compounds and intermediates", "Silicon carbide", "Power electronics and abrasives.", 74, "", ["China", "Brazil"], False, "near", "DOE: near-critical short term, critical medium term (abrasive figure shown)."),
 ("Compounds and intermediates", "Gallium arsenide and gallium nitride", "Compound semiconductors for radar, 5G and LEDs.", 100, "", ["Canada", "Japan", "China", "Germany"], True, "", "Figures are for gallium, the input."),
 ("Compounds and intermediates", "Synthetic graphite", "Battery anode material.", None, "", [], True, "", "USGS lists synthetic graphite; China refines over 90% of graphite (IEA)."),
 ("Compounds and intermediates", "Magnesium compounds", "Refractories and chemicals.", 59, "", ["China", "Brazil", "Canada", "Israel"], False, "", ""),
 ("Energy and industrial minerals", "Natural graphite", "Flake graphite for batteries and refractories.", 100, "", ["China", "Canada", "Mozambique", "Mexico"], True, "critical", "DOE: critical short term."),
 ("Energy and industrial minerals", "Metallurgical coal", "Coking coal for steelmaking.", None, "", [], True, "list", "On the USGS 2025 list and added to the DOE list in May 2025."),
 ("Energy and industrial minerals", "Phosphate", "Fertilizer and batteries (LFP).", None, "", [], True, "", "USGS: phosphate rock net import reliance under 20%."),
 ("Energy and industrial minerals", "Potash", "Potassium fertilizer.", 92, "", ["Canada", "Russia", "Israel"], True, "", ""),
 ("Energy and industrial minerals", "Helium", "Cooling for MRI, chips and fiber optics.", None, "", [], False, "list", "Added to the DOE critical materials list in October 2026. USGS lists the US as a net exporter."),
]

SRC = [
 {"t": "USGS, Final 2025 List of Critical Minerals (Federal Register, 7 Nov 2025)", "u": "https://www.govinfo.gov/content/pkg/FR-2025-11-07/html/2025-19813.htm"},
 {"t": "USGS, Mineral Commodity Summaries 2026, Figure 2", "u": "https://pubs.usgs.gov/periodicals/mcs2026/mcs2026.pdf"},
 {"t": "DOE, Critical Materials Assessment (July 2023)", "u": "https://www.energy.gov/sites/default/files/2023-07/doe-critical-material-assessment_07312023.pdf"},
 {"t": "DOE, What are critical minerals and materials", "u": "https://www.energy.gov/cmm/what-are-critical-minerals-and-materials"},
]

def main():
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    data = {
        "built": "2026-12-07",
        "families": FAMILIES,
        "usgs_other": USGS_OTHER,
        "usgs_added_2025": ["boron", "copper", "lead", "metallurgical coal", "phosphate", "potash", "rhenium", "silicon", "silver", "uranium"],
        "doe_note": "DOE 2023 classes are shown where named in the report text. The 2023 medium-term list has 13 critical materials and only some are named in the text we could read; per-material scores were not readable. Rhodium and palladium were screened out.",
        "elements": build_elements(),
        "chart": [{"name": a, "nir": b, "q": c, "sources": d, "usgs": e} for a, b, c, d, e in CHART],
        "others": [{"group": g, "name": n, "role": r, "nir": nir, "q": q, "sources": s, "usgs": u, "doe": d, "note": note} for g, n, r, nir, q, s, u, d, note in OTHERS],
        "sources": SRC,
    }
    json.dump(data, open("data/cm-atlas.json", "w"), indent=1, ensure_ascii=False)
    n_usgs = sum(1 for e in data["elements"] if e["usgs"])
    print("elements flagged USGS:", n_usgs, "+", len(USGS_OTHER), "non-element =", n_usgs + len(USGS_OTHER))
    print("chart rows:", len(CHART), "others:", len(OTHERS))

if __name__ == "__main__":
    main()
