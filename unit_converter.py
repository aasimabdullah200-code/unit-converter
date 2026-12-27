"""
EngiConvert Desktop — Engineering Unit Converter (Python / Tkinter)
Branches: Common · CS / IT · Mechanical · Civil · ECE / Electrical
Includes: Standard unit converter, All-Units live table, CS Number Base converter,
and Civil Steel Rebar & Concrete Mix estimator.

Run: python unit_converter.py  (Python stdlib only — no pip installs needed)
"""

from __future__ import annotations

import math
import tkinter as tk
from tkinter import ttk, messagebox

# Exact physical constants
G0 = 9.80665
LB = 0.45359237
IN = 0.0254
FT = 0.3048
YD = 0.9144
MI = 1609.344
LBF = LB * G0
GAL_US = 0.003785411784
GAL_UK = 0.00454609
BTU_IT = 1055.05585262
CAL_IT = 4.1868

BRANCH_LABELS = {
    "all": "All",
    "common": "Common",
    "cs": "CS / IT",
    "mech": "Mechanical",
    "civil": "Civil",
    "ece": "ECE / Elec",
}

# Category definitions: linear units use {"id", "name", "sym", "factor"} to SI base.
# Nonlinear units set "nonlinear": True and provide "to_base" / "from_base".
CATEGORIES: list[dict] = [
    # Common
    {
        "id": "length", "name": "Length / Distance", "branches": ["common", "civil", "mech"],
        "default_from": "m", "default_to": "ft",
        "units": [
            ("nm", "Nanometer", "nm", 1e-9), ("um", "Micrometer", "µm", 1e-6),
            ("mm", "Millimeter", "mm", 1e-3), ("cm", "Centimeter", "cm", 1e-2),
            ("m", "Meter", "m", 1.0), ("km", "Kilometer", "km", 1000.0),
            ("mil", "Mil (thou)", "mil", IN / 1000.0), ("in", "Inch", "in", IN),
            ("ft", "Foot", "ft", FT), ("yd", "Yard", "yd", YD),
            ("ch", "Chain (survey)", "ch", 20.1168), ("mi", "Mile", "mi", MI),
            ("nmi", "Nautical mile", "nmi", 1852.0),
        ],
    },
    {
        "id": "area", "name": "Area", "branches": ["common", "civil"],
        "default_from": "m2", "default_to": "ft2",
        "units": [
            ("mm2", "Square millimeter", "mm²", 1e-6), ("cm2", "Square centimeter", "cm²", 1e-4),
            ("m2", "Square meter", "m²", 1.0), ("ha", "Hectare", "ha", 1e4),
            ("km2", "Square kilometer", "km²", 1e6), ("in2", "Square inch", "in²", IN ** 2),
            ("ft2", "Square foot", "ft²", FT ** 2), ("yd2", "Square yard", "yd²", YD ** 2),
            ("ac", "Acre", "ac", 4046.8564224), ("mi2", "Square mile", "mi²", MI ** 2),
        ],
    },
    {
        "id": "volume", "name": "Volume / Capacity", "branches": ["common", "civil", "mech"],
        "default_from": "m3", "default_to": "L",
        "units": [
            ("mm3", "Cubic millimeter", "mm³", 1e-9), ("cm3", "Cubic cm (cc)", "cm³", 1e-6),
            ("mL", "Milliliter", "mL", 1e-6), ("L", "Liter", "L", 1e-3),
            ("m3", "Cubic meter", "m³", 1.0), ("in3", "Cubic inch", "in³", IN ** 3),
            ("ft3", "Cubic foot", "ft³", FT ** 3), ("yd3", "Cubic yard", "yd³", YD ** 3),
            ("floz_us", "US fl oz", "fl oz", GAL_US / 128.0), ("qt_us", "US quart", "qt", GAL_US / 4.0),
            ("gal_us", "US gallon", "gal (US)", GAL_US), ("gal_uk", "UK gallon", "gal (UK)", GAL_UK),
            ("bbl", "Oil barrel", "bbl", GAL_US * 42.0),
        ],
    },
    {
        "id": "mass", "name": "Mass / Weight", "branches": ["common", "mech", "civil"],
        "default_from": "kg", "default_to": "lb",
        "units": [
            ("ug", "Microgram", "µg", 1e-9), ("mg", "Milligram", "mg", 1e-6),
            ("g", "Gram", "g", 1e-3), ("kg", "Kilogram", "kg", 1.0),
            ("t", "Metric tonne", "t", 1000.0), ("oz", "Ounce (avdp)", "oz", LB / 16.0),
            ("lb", "Pound", "lb", LB), ("slug", "Slug", "slug", LBF / FT),
            ("st", "Stone", "st", LB * 14.0), ("ton_us", "Short ton (US)", "ton (US)", LB * 2000.0),
            ("ton_uk", "Long ton (UK)", "ton (UK)", LB * 2240.0),
        ],
    },
    {
        "id": "temperature", "name": "Temperature", "branches": ["common", "mech"],
        "default_from": "C", "default_to": "F", "nonlinear": True,
        "units": [
            ("C", "Celsius", "°C", lambda v: v + 273.15, lambda v: v - 273.15),
            ("F", "Fahrenheit", "°F", lambda v: (v - 32.0) * 5.0 / 9.0 + 273.15, lambda v: (v - 273.15) * 9.0 / 5.0 + 32.0),
            ("K", "Kelvin", "K", lambda v: v, lambda v: v),
            ("R", "Rankine", "°R", lambda v: v * 5.0 / 9.0, lambda v: v * 9.0 / 5.0),
        ],
    },
    {
        "id": "time", "name": "Time / Latency", "branches": ["common", "cs"],
        "default_from": "ms", "default_to": "s",
        "units": [
            ("ps", "Picosecond", "ps", 1e-12), ("ns", "Nanosecond", "ns", 1e-9),
            ("us", "Microsecond", "µs", 1e-6), ("ms", "Millisecond", "ms", 1e-3),
            ("s", "Second", "s", 1.0), ("min", "Minute", "min", 60.0),
            ("h", "Hour", "h", 3600.0), ("d", "Day", "d", 86400.0),
            ("wk", "Week", "wk", 604800.0), ("yr", "Julian Year", "yr", 31557600.0),
        ],
    },
    {
        "id": "speed", "name": "Speed / Velocity", "branches": ["common", "mech"],
        "default_from": "m/s", "default_to": "km/h",
        "units": [
            ("m/s", "Meters/sec", "m/s", 1.0), ("km/h", "Kilometers/hr", "km/h", 1.0 / 3.6),
            ("ft/s", "Feet/sec", "ft/s", FT), ("mph", "Miles/hr", "mph", MI / 3600.0),
            ("kn", "Knot", "kn", 1852.0 / 3600.0), ("mach", "Mach (sea level)", "Ma", 340.29),
        ],
    },
    {
        "id": "angle", "name": "Angle", "branches": ["common", "civil", "mech"],
        "default_from": "deg", "default_to": "rad",
        "units": [
            ("deg", "Degree", "°", math.pi / 180.0), ("rad", "Radian", "rad", 1.0),
            ("grad", "Gradian", "grad", math.pi / 200.0), ("arcmin", "Arcminute", "′", math.pi / 10800.0),
            ("arcsec", "Arcsecond", "″", math.pi / 648000.0), ("rev", "Revolution", "rev", math.tau),
        ],
    },
    # CS / IT
    {
        "id": "data_storage", "name": "Data Storage", "branches": ["cs"],
        "default_from": "GiB", "default_to": "GB",
        "units": [
            ("bit", "Bit", "b", 0.125), ("nibble", "Nibble", "nib", 0.5), ("B", "Byte", "B", 1.0),
            ("kB", "Kilobyte (10³)", "kB", 1e3), ("MB", "Megabyte (10⁶)", "MB", 1e6),
            ("GB", "Gigabyte (10⁹)", "GB", 1e9), ("TB", "Terabyte (10¹²)", "TB", 1e12),
            ("PB", "Petabyte (10¹⁵)", "PB", 1e15), ("EB", "Exabyte (10¹⁸)", "EB", 1e18),
            ("KiB", "Kibibyte (2¹⁰)", "KiB", 1024.0), ("MiB", "Mebibyte (2²⁰)", "MiB", 1024.0 ** 2),
            ("GiB", "Gibibyte (2³⁰)", "GiB", 1024.0 ** 3), ("TiB", "Tebibyte (2⁴⁰)", "TiB", 1024.0 ** 4),
            ("PiB", "Pebibyte (2⁵⁰)", "PiB", 1024.0 ** 5), ("EiB", "Exbibyte (2⁶⁰)", "EiB", 1024.0 ** 6),
        ],
    },
    {
        "id": "data_rate", "name": "Data Transfer Rate", "branches": ["cs"],
        "default_from": "Mbps", "default_to": "MB/s",
        "units": [
            ("bps", "bps", "bps", 1.0), ("kbps", "kbps", "kbps", 1e3),
            ("Mbps", "Mbps", "Mbps", 1e6), ("Gbps", "Gbps", "Gbps", 1e9), ("Tbps", "Tbps", "Tbps", 1e12),
            ("B/s", "B/s", "B/s", 8.0), ("kB/s", "kB/s", "kB/s", 8e3),
            ("MB/s", "MB/s", "MB/s", 8e6), ("GB/s", "GB/s", "GB/s", 8e9),
            ("KiB/s", "KiB/s", "KiB/s", 8.0 * 1024.0), ("MiB/s", "MiB/s", "MiB/s", 8.0 * 1024.0 ** 2),
            ("GiB/s", "GiB/s", "GiB/s", 8.0 * 1024.0 ** 3),
        ],
    },
    {
        "id": "frequency", "name": "Frequency / RPM", "branches": ["cs", "mech"],
        "default_from": "GHz", "default_to": "MHz",
        "units": [
            ("Hz", "Hertz", "Hz", 1.0), ("kHz", "Kilohertz", "kHz", 1e3),
            ("MHz", "Megahertz", "MHz", 1e6), ("GHz", "Gigahertz", "GHz", 1e9), ("THz", "Terahertz", "THz", 1e12),
            ("rpm", "RPM", "rpm", 1.0 / 60.0), ("rps", "RPS", "rps", 1.0), ("rad/s", "rad/s", "rad/s", 1.0 / math.tau),
        ],
    },
    {
        "id": "css_units", "name": "CSS / Typography (96 DPI)", "branches": ["cs"],
        "default_from": "px", "default_to": "pt",
        "units": [
            ("px", "CSS Pixel", "px", 1.0), ("pt", "Point", "pt", 96.0 / 72.0),
            ("pc", "Pica", "pc", 96.0 / 6.0), ("in", "Inch", "in", 96.0),
            ("cm", "Centimeter", "cm", 96.0 / 2.54), ("mm", "Millimeter", "mm", 96.0 / 25.4),
            ("Q", "Quarter-mm", "Q", 96.0 / 101.6),
        ],
    },
    # Mechanical
    {
        "id": "force", "name": "Force", "branches": ["mech", "civil"],
        "default_from": "kN", "default_to": "kip",
        "units": [
            ("mN", "Millinewton", "mN", 1e-3), ("N", "Newton", "N", 1.0),
            ("kN", "Kilonewton", "kN", 1e3), ("MN", "Meganewton", "MN", 1e6),
            ("dyn", "Dyne", "dyn", 1e-5), ("kgf", "Kilogram-force", "kgf", G0),
            ("tf", "Tonne-force", "tf", G0 * 1000.0), ("ozf", "Ounce-force", "ozf", LBF / 16.0),
            ("lbf", "Pound-force", "lbf", LBF), ("kip", "Kip", "kip", LBF * 1000.0),
            ("pdl", "Poundal", "pdl", LB * FT),
        ],
    },
    {
        "id": "pressure", "name": "Pressure / Stress", "branches": ["mech", "civil"],
        "default_from": "MPa", "default_to": "psi",
        "units": [
            ("Pa", "Pascal", "Pa", 1.0), ("kPa", "Kilopascal", "kPa", 1e3),
            ("MPa", "Megapascal (N/mm²)", "MPa", 1e6), ("GPa", "Gigapascal", "GPa", 1e9),
            ("mbar", "Millibar", "mbar", 100.0), ("bar", "Bar", "bar", 1e5),
            ("atm", "Atmosphere", "atm", 101325.0), ("torr", "Torr / mmHg", "mmHg", 101325.0 / 760.0),
            ("inHg", "inHg", "inHg", (101325.0 / 760.0) * 25.4), ("mmH2O", "mmH₂O", "mmH₂O", G0),
            ("psi", "psi", "psi", LBF / (IN * IN)), ("ksi", "ksi", "ksi", (LBF * 1000.0) / (IN * IN)),
            ("psf", "psf", "psf", LBF / (FT * FT)), ("ksf", "ksf", "ksf", (LBF * 1000.0) / (FT * FT)),
            ("kgf/cm2", "kgf/cm²", "kgf/cm²", G0 * 1e4), ("kgf/m2", "kgf/m²", "kgf/m²", G0),
        ],
    },
    {
        "id": "energy", "name": "Energy / Work / Heat", "branches": ["mech", "common"],
        "default_from": "kWh", "default_to": "MJ",
        "units": [
            ("eV", "Electronvolt", "eV", 1.602176634e-19), ("erg", "Erg", "erg", 1e-7),
            ("J", "Joule", "J", 1.0), ("kJ", "Kilojoule", "kJ", 1e3),
            ("MJ", "Megajoule", "MJ", 1e6), ("GJ", "Gigajoule", "GJ", 1e9),
            ("Wh", "Watt-hour", "Wh", 3600.0), ("kWh", "Kilowatt-hour", "kWh", 3.6e6),
            ("MWh", "Megawatt-hour", "MWh", 3.6e9), ("cal", "Calorie (IT)", "cal", CAL_IT),
            ("kcal", "Kilocalorie (IT)", "kcal", CAL_IT * 1000.0), ("BTU", "BTU (IT)", "BTU", BTU_IT),
            ("therm", "Therm (US)", "thm", BTU_IT * 1e5), ("ftlbf", "ft·lbf", "ft·lbf", LBF * FT),
        ],
    },
    {
        "id": "power", "name": "Power / HVAC", "branches": ["mech", "common"],
        "default_from": "kW", "default_to": "hp",
        "units": [
            ("mW", "Milliwatt", "mW", 1e-3), ("W", "Watt", "W", 1.0),
            ("kW", "Kilowatt", "kW", 1e3), ("MW", "Megawatt", "MW", 1e6), ("GW", "Gigawatt", "GW", 1e9),
            ("hp", "Horsepower (mech)", "hp", 550.0 * LBF * FT), ("PS", "Metric hp (PS)", "PS", 75.0 * G0),
            ("BTU/h", "BTU/h", "BTU/h", BTU_IT / 3600.0), ("TR", "Ton of refrig.", "TR", (BTU_IT * 12000.0) / 3600.0),
            ("ftlbf/s", "ft·lbf/s", "ft·lbf/s", LBF * FT), ("kcal/h", "kcal/h", "kcal/h", (CAL_IT * 1000.0) / 3600.0),
        ],
    },
    {
        "id": "torque", "name": "Torque / Bending Moment", "branches": ["mech", "civil"],
        "default_from": "N·m", "default_to": "lbf·ft",
        "units": [
            ("N·mm", "N·mm", "N·mm", 1e-3), ("N·cm", "N·cm", "N·cm", 1e-2),
            ("N·m", "N·m", "N·m", 1.0), ("kN·m", "kN·m", "kN·m", 1e3), ("MN·m", "MN·m", "MN·m", 1e6),
            ("kgf·cm", "kgf·cm", "kgf·cm", G0 * 1e-2), ("kgf·m", "kgf·m", "kgf·m", G0),
            ("ozf·in", "ozf·in", "ozf·in", (LBF / 16.0) * IN), ("lbf·in", "lbf·in", "lbf·in", LBF * IN),
            ("lbf·ft", "lbf·ft", "lbf·ft", LBF * FT), ("kip·ft", "kip·ft", "kip·ft", LBF * 1000.0 * FT),
            ("kip·in", "kip·in", "kip·in", LBF * 1000.0 * IN),
        ],
    },
    {
        "id": "density", "name": "Density", "branches": ["mech", "civil"],
        "default_from": "kg/m3", "default_to": "lb/ft3",
        "units": [
            ("kg/m3", "kg/m³", "kg/m³", 1.0), ("g/cm3", "g/cm³", "g/cm³", 1000.0),
            ("kg/L", "kg/L", "kg/L", 1000.0), ("t/m3", "t/m³", "t/m³", 1000.0),
            ("lb/ft3", "lb/ft³", "lb/ft³", LB / (FT ** 3)), ("lb/in3", "lb/in³", "lb/in³", LB / (IN ** 3)),
            ("lb/gal", "lb/US gal", "lb/gal", LB / GAL_US), ("slug/ft3", "slug/ft³", "slug/ft³", (LBF / FT) / (FT ** 3)),
        ],
    },
    {
        "id": "dyn_visc", "name": "Dynamic Viscosity", "branches": ["mech"],
        "default_from": "Pa·s", "default_to": "cP",
        "units": [
            ("Pa·s", "Pa·s", "Pa·s", 1.0), ("mPa·s", "mPa·s", "mPa·s", 1e-3),
            ("P", "Poise", "P", 0.1), ("cP", "Centipoise", "cP", 1e-3),
            ("lbf·s/ft2", "lbf·s/ft²", "lbf·s/ft²", LBF / (FT * FT)),
            ("lbf·s/in2", "reyn (lbf·s/in²)", "reyn", LBF / (IN * IN)),
            ("lb/ft·s", "lb/(ft·s)", "lb/(ft·s)", LB / FT),
        ],
    },
    {
        "id": "kin_visc", "name": "Kinematic Viscosity", "branches": ["mech"],
        "default_from": "cSt", "default_to": "m2/s",
        "units": [
            ("m2/s", "m²/s", "m²/s", 1.0), ("cm2/s", "cm²/s", "cm²/s", 1e-4),
            ("mm2/s", "mm²/s", "mm²/s", 1e-6), ("St", "Stokes", "St", 1e-4),
            ("cSt", "Centistokes", "cSt", 1e-6), ("ft2/s", "ft²/s", "ft²/s", FT * FT),
            ("in2/s", "in²/s", "in²/s", IN * IN),
        ],
    },
    {
        "id": "flow_vol", "name": "Volumetric Flow Rate", "branches": ["mech", "civil"],
        "default_from": "m3/s", "default_to": "L/min",
        "units": [
            ("m3/s", "m³/s (cumec)", "m³/s", 1.0), ("m3/min", "m³/min", "m³/min", 1.0 / 60.0),
            ("m3/h", "m³/h", "m³/h", 1.0 / 3600.0), ("L/s", "L/s", "L/s", 1e-3),
            ("L/min", "L/min", "L/min", 1e-3 / 60.0), ("L/h", "L/h", "L/h", 1e-3 / 3600.0),
            ("cfs", "ft³/s (cfs)", "cfs", FT ** 3), ("cfm", "ft³/min (cfm)", "cfm", (FT ** 3) / 60.0),
            ("gpm", "US gpm", "gpm", GAL_US / 60.0), ("gph", "US gph", "gph", GAL_US / 3600.0),
            ("bpd", "Oil bbl/day", "bbl/d", (GAL_US * 42.0) / 86400.0),
        ],
    },
    {
        "id": "flow_mass", "name": "Mass Flow Rate", "branches": ["mech"],
        "default_from": "kg/s", "default_to": "lb/h",
        "units": [
            ("g/s", "g/s", "g/s", 1e-3), ("kg/s", "kg/s", "kg/s", 1.0),
            ("kg/min", "kg/min", "kg/min", 1.0 / 60.0), ("kg/h", "kg/h", "kg/h", 1.0 / 3600.0),
            ("t/h", "t/h", "t/h", 1000.0 / 3600.0), ("lb/s", "lb/s", "lb/s", LB),
            ("lb/min", "lb/min", "lb/min", LB / 60.0), ("lb/h", "lb/h", "lb/h", LB / 3600.0),
            ("ton/h", "Short ton/h", "ton/h", (LB * 2000.0) / 3600.0),
        ],
    },
    {
        "id": "therm_cond", "name": "Thermal Conductivity", "branches": ["mech", "civil"],
        "default_from": "W/(m·K)", "default_to": "BTU/(h·ft·F)",
        "units": [
            ("W/(m·K)", "W/(m·K)", "W/(m·K)", 1.0), ("W/(cm·K)", "W/(cm·K)", "W/(cm·K)", 100.0),
            ("kW/(m·K)", "kW/(m·K)", "kW/(m·K)", 1000.0),
            ("kcal/(h·m·C)", "kcal/(h·m·°C)", "kcal/(h·m·°C)", (CAL_IT * 1000.0) / 3600.0),
            ("BTU/(h·ft·F)", "BTU/(h·ft·°F)", "BTU/(h·ft·°F)", BTU_IT / (3600.0 * FT * (5.0 / 9.0))),
            ("BTU·in/(h·ft2·F)", "BTU·in/(h·ft²·°F)", "BTU·in/(h·ft²·°F)", (BTU_IT * IN) / (3600.0 * FT * FT * (5.0 / 9.0))),
        ],
    },
    {
        "id": "spec_heat", "name": "Specific Heat Capacity", "branches": ["mech"],
        "default_from": "kJ/(kg·K)", "default_to": "BTU/(lb·F)",
        "units": [
            ("J/(kg·K)", "J/(kg·K)", "J/(kg·K)", 1.0), ("kJ/(kg·K)", "kJ/(kg·K)", "kJ/(kg·K)", 1000.0),
            ("cal/(g·C)", "cal/(g·°C)", "cal/(g·°C)", CAL_IT * 1000.0),
            ("kcal/(kg·C)", "kcal/(kg·°C)", "kcal/(kg·°C)", CAL_IT * 1000.0),
            ("BTU/(lb·F)", "BTU/(lb·°F)", "BTU/(lb·°F)", BTU_IT / (LB * (5.0 / 9.0))),
        ],
    },
    {
        "id": "fuel_econ", "name": "Fuel Economy", "branches": ["mech", "common"],
        "default_from": "mpg_us", "default_to": "L/100km", "nonlinear": True,
        "units": [
            ("km/L", "km/L", "km/L", lambda v: v, lambda v: v),
            ("L/100km", "L/100km", "L/100km", lambda v: math.nan if v == 0 else 100.0 / v, lambda v: math.nan if v == 0 else 100.0 / v),
            ("mpg_us", "mpg (US)", "mpg (US)", lambda v: v * (MI / 1000.0) / (GAL_US * 1000.0), lambda v: v * (GAL_US * 1000.0) / (MI / 1000.0)),
            ("mpg_uk", "mpg (UK)", "mpg (UK)", lambda v: v * (MI / 1000.0) / (GAL_UK * 1000.0), lambda v: v * (GAL_UK * 1000.0) / (MI / 1000.0)),
        ],
    },
    # Civil
    {
        "id": "line_load", "name": "Distributed Load (Line)", "branches": ["civil"],
        "default_from": "kN/m", "default_to": "kip/ft",
        "units": [
            ("N/m", "N/m", "N/m", 1.0), ("kN/m", "kN/m (N/mm)", "kN/m", 1e3),
            ("MN/m", "MN/m", "MN/m", 1e6), ("kgf/m", "kgf/m", "kgf/m", G0),
            ("tf/m", "tf/m", "tf/m", G0 * 1000.0), ("lbf/ft", "lbf/ft (plf)", "lbf/ft", LBF / FT),
            ("kip/ft", "kip/ft (klf)", "kip/ft", (LBF * 1000.0) / FT),
            ("lbf/in", "lbf/in", "lbf/in", LBF / IN), ("kip/in", "kip/in", "kip/in", (LBF * 1000.0) / IN),
        ],
    },
    {
        "id": "unit_weight", "name": "Specific Weight (γ)", "branches": ["civil", "mech"],
        "default_from": "kN/m3", "default_to": "lbf/ft3",
        "units": [
            ("N/m3", "N/m³", "N/m³", 1.0), ("kN/m3", "kN/m³", "kN/m³", 1e3),
            ("MN/m3", "MN/m³", "MN/m³", 1e6), ("kgf/m3", "kgf/m³", "kgf/m³", G0),
            ("lbf/ft3", "lbf/ft³ (pcf)", "pcf", LBF / (FT ** 3)),
            ("kip/ft3", "kip/ft³ (kcf)", "kcf", (LBF * 1000.0) / (FT ** 3)),
            ("lbf/in3", "lbf/in³ (pci)", "pci", LBF / (IN ** 3)),
        ],
    },
    {
        "id": "inertia_area", "name": "Moment of Inertia (I)", "branches": ["civil", "mech"],
        "default_from": "cm4", "default_to": "in4",
        "units": [
            ("mm4", "mm⁴", "mm⁴", 1e-12), ("cm4", "cm⁴", "cm⁴", 1e-8),
            ("m4", "m⁴", "m⁴", 1.0), ("in4", "in⁴", "in⁴", IN ** 4), ("ft4", "ft⁴", "ft⁴", FT ** 4),
        ],
    },
    {
        "id": "sec_modulus", "name": "Section Modulus (Z / S)", "branches": ["civil", "mech"],
        "default_from": "cm3", "default_to": "in3",
        "units": [
            ("mm3", "mm³", "mm³", 1e-9), ("cm3", "cm³", "cm³", 1e-6),
            ("m3", "m³", "m³", 1.0), ("in3", "in³", "in³", IN ** 3), ("ft3", "ft³", "ft³", FT ** 3),
        ],
    },
    {
        "id": "permeability", "name": "Hydraulic Conductivity (k)", "branches": ["civil"],
        "default_from": "cm/s", "default_to": "m/day",
        "units": [
            ("m/s", "m/s", "m/s", 1.0), ("cm/s", "cm/s", "cm/s", 1e-2),
            ("mm/s", "mm/s", "mm/s", 1e-3), ("m/day", "m/day", "m/day", 1.0 / 86400.0),
            ("ft/s", "ft/s", "ft/s", FT), ("ft/day", "ft/day", "ft/day", FT / 86400.0),
            ("in/h", "in/h", "in/h", IN / 3600.0),
        ],
    },
    {
        "id": "slope", "name": "Slope / Grade", "branches": ["civil"],
        "default_from": "pct", "default_to": "deg", "nonlinear": True,
        "units": [
            ("ratio", "Rise / Run", "ratio", lambda v: v, lambda v: v),
            ("pct", "Percent (%)", "%", lambda v: v / 100.0, lambda v: v * 100.0),
            ("permil", "Per mille (‰)", "‰", lambda v: v / 1000.0, lambda v: v * 1000.0),
            ("deg", "Degrees", "°", lambda v: math.tan(math.radians(v)), lambda v: math.degrees(math.atan(v))),
            ("rad", "Radians", "rad", lambda v: math.tan(v), lambda v: math.atan(v)),
            ("in/ft", "in/ft (roof)", "in/ft", lambda v: v / 12.0, lambda v: v * 12.0),
            ("ft/mi", "ft/mi", "ft/mi", lambda v: v / 5280.0, lambda v: v * 5280.0),
        ],
    },
    # ECE / Electrical
    {
        "id": "voltage", "name": "Voltage", "branches": ["ece"],
        "default_from": "V", "default_to": "mV",
        "units": [
            ("nV", "Nanovolt", "nV", 1e-9), ("uV", "Microvolt", "µV", 1e-6),
            ("mV", "Millivolt", "mV", 1e-3), ("V", "Volt", "V", 1.0),
            ("kV", "Kilovolt", "kV", 1e3), ("MV", "Megavolt", "MV", 1e6),
        ],
    },
    {
        "id": "current", "name": "Electric Current", "branches": ["ece"],
        "default_from": "A", "default_to": "mA",
        "units": [
            ("pA", "Picoampere", "pA", 1e-12), ("nA", "Nanoampere", "nA", 1e-9),
            ("uA", "Microampere", "µA", 1e-6), ("mA", "Milliampere", "mA", 1e-3),
            ("A", "Ampere", "A", 1.0), ("kA", "Kiloampere", "kA", 1e3),
        ],
    },
    {
        "id": "resistance", "name": "Resistance", "branches": ["ece"],
        "default_from": "kOhm", "default_to": "Ohm",
        "units": [
            ("uOhm", "Microohm", "µΩ", 1e-6), ("mOhm", "Milliohm", "mΩ", 1e-3),
            ("Ohm", "Ohm", "Ω", 1.0), ("kOhm", "Kiloohm", "kΩ", 1e3),
            ("MOhm", "Megaohm", "MΩ", 1e6), ("GOhm", "Gigaohm", "GΩ", 1e9),
        ],
    },
    {
        "id": "conductance", "name": "Conductance", "branches": ["ece"],
        "default_from": "mS", "default_to": "uS",
        "units": [
            ("uS", "Microsiemens", "µS", 1e-6), ("mS", "Millisiemens", "mS", 1e-3),
            ("S", "Siemens (mho)", "S", 1.0), ("kS", "Kilosiemens", "kS", 1e3),
        ],
    },
    {
        "id": "capacitance", "name": "Capacitance", "branches": ["ece"],
        "default_from": "uF", "default_to": "nF",
        "units": [
            ("pF", "Picofarad", "pF", 1e-12), ("nF", "Nanofarad", "nF", 1e-9),
            ("uF", "Microfarad", "µF", 1e-6), ("mF", "Millifarad", "mF", 1e-3),
            ("F", "Farad", "F", 1.0),
        ],
    },
    {
        "id": "inductance", "name": "Inductance", "branches": ["ece"],
        "default_from": "mH", "default_to": "uH",
        "units": [
            ("nH", "Nanohenry", "nH", 1e-9), ("uH", "Microhenry", "µH", 1e-6),
            ("mH", "Millihenry", "mH", 1e-3), ("H", "Henry", "H", 1.0),
        ],
    },
    {
        "id": "charge", "name": "Electric Charge", "branches": ["ece", "common"],
        "default_from": "mAh", "default_to": "C",
        "units": [
            ("pC", "Picocoulomb", "pC", 1e-12), ("nC", "Nanocoulomb", "nC", 1e-9),
            ("uC", "Microcoulomb", "µC", 1e-6), ("mC", "Millicoulomb", "mC", 1e-3),
            ("C", "Coulomb", "C", 1.0), ("mAh", "mAh", "mAh", 3.6),
            ("Ah", "Ah", "Ah", 3600.0), ("kAh", "kAh", "kAh", 3.6e6),
        ],
    },
    {
        "id": "mag_flux", "name": "Magnetic Flux", "branches": ["ece"],
        "default_from": "Wb", "default_to": "Mx",
        "units": [
            ("Mx", "Maxwell", "Mx", 1e-8), ("uWb", "Microweber", "µWb", 1e-6),
            ("mWb", "Milliweber", "mWb", 1e-3), ("Wb", "Weber", "Wb", 1.0),
        ],
    },
    {
        "id": "mag_density", "name": "Magnetic Flux Density (B)", "branches": ["ece"],
        "default_from": "mT", "default_to": "G",
        "units": [
            ("nT", "Nanotesla", "nT", 1e-9), ("uT", "Microtesla", "µT", 1e-6),
            ("mT", "Millitesla", "mT", 1e-3), ("T", "Tesla", "T", 1.0),
            ("G", "Gauss", "G", 1e-4), ("mG", "Milligauss", "mG", 1e-7),
        ],
    },
    {
        "id": "rf_power", "name": "RF / Signal Power (dBm)", "branches": ["ece", "cs"],
        "default_from": "dBm", "default_to": "mW", "nonlinear": True,
        "units": [
            ("uW", "Microwatt", "µW", lambda v: v * 1e-6, lambda v: v * 1e6),
            ("mW", "Milliwatt", "mW", lambda v: v * 1e-3, lambda v: v * 1e3),
            ("W", "Watt", "W", lambda v: v, lambda v: v),
            ("kW", "Kilowatt", "kW", lambda v: v * 1e3, lambda v: v * 1e-3),
            ("dBm", "dBm", "dBm", lambda v: 10.0 ** ((v - 30.0) / 10.0), lambda v: math.nan if v <= 0 else 10.0 * math.log10(v) + 30.0),
            ("dBW", "dBW", "dBW", lambda v: 10.0 ** (v / 10.0), lambda v: math.nan if v <= 0 else 10.0 * math.log10(v)),
        ],
    },
    {
        "id": "illuminance", "name": "Illuminance (Light)", "branches": ["ece", "civil"],
        "default_from": "lx", "default_to": "fc",
        "units": [
            ("lx", "Lux (lm/m²)", "lx", 1.0), ("fc", "Foot-candle", "fc", 1.0 / (FT * FT)),
            ("ph", "Phot", "ph", 1e4),
        ],
    },
]


def convert_value(cat: dict, value: float, from_id: str, to_id: str) -> float:
    if not math.isfinite(value):
        return math.nan
    if from_id == to_id:
        return value
    u_map = {u[0]: u for u in cat["units"]}
    uf = u_map[from_id]
    ut = u_map[to_id]
    if cat.get("nonlinear"):
        return ut[4](uf[3](value))
    return (value * uf[3]) / ut[3]


def format_number(n: float, precision: str = "auto", sci: bool = False) -> str:
    if not math.isfinite(n):
        return "—"
    if n == 0:
        return "0"
    if sci:
        sig = 6 if precision == "auto" else max(1, int(precision) - 1)
        return f"{n:.{sig}e}"
    if precision != "auto":
        sig = int(precision)
        return f"{n:.{sig}g}"
    abs_n = abs(n)
    if abs_n >= 1e12 or abs_n < 1e-7:
        return f"{n:.6e}"
    return f"{n:.10g}"


def group_binary(bin_str: str) -> str:
    neg = bin_str.startswith("-")
    raw = bin_str[1:] if neg else bin_str
    pad = ((len(raw) + 3) // 4) * 4
    padded = raw.zfill(pad)
    grouped = " ".join(padded[i : i + 4] for i in range(0, len(padded), 4))
    return f"-{grouped}" if neg else grouped


class EngiConvertApp(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("EngiConvert — Engineering Unit Converter (CS · Mech · Civil · ECE)")
        self.geometry("1040x680")
        self.minsize(820, 560)

        style = ttk.Style(self)
        if "clam" in style.theme_names():
            style.theme_use("clam")

        self.notebook = ttk.Notebook(self)
        self.notebook.pack(fill="both", expand=True, padx=10, pady=10)

        self._build_converter_tab()
        self._build_base_tab()
        self._build_civil_tab()

        self._populate_categories()

    # -------------------- Tab 1: Unit Converter --------------------
    def _build_converter_tab(self) -> None:
        tab = ttk.Frame(self.notebook, padding=10)
        self.notebook.add(tab, text="  Unit Converter  ")

        # Menu button (☰) for branch selection + search
        top = ttk.Frame(tab)
        top.pack(fill="x", pady=(0, 8))

        self.branch_var = tk.StringVar(value="common")
        self.branch_btn = ttk.Menubutton(top, text="☰  Branches", width=13)
        self.branch_menu = tk.Menu(self.branch_btn, tearoff=0)
        for key in ["common", "cs", "mech", "civil", "ece", "all"]:
            if key == "all":
                self.branch_menu.add_separator()
            self.branch_menu.add_radiobutton(
                label=BRANCH_LABELS[key],
                value=key,
                variable=self.branch_var,
                command=self._on_branch_change,
            )
        self.branch_btn["menu"] = self.branch_menu
        self.branch_btn.pack(side="left", padx=(0, 10))

        self.branch_lbl = ttk.Label(top, text="Showing: Common", font=("Segoe UI", 10, "bold"))
        self.branch_lbl.pack(side="left")

        ttk.Label(top, text="Search:").pack(side="right", padx=(12, 4))
        self.search_var = tk.StringVar()
        self.search_var.trace_add("write", lambda *_: self._populate_categories())
        ttk.Entry(top, textvariable=self.search_var, width=22).pack(side="right")

        # Split pane: sidebar + main
        paned = ttk.Panedwindow(tab, orient="horizontal")
        paned.pack(fill="both", expand=True)

        left = ttk.Frame(paned, padding=(0, 0, 8, 0))
        self.cat_listbox = tk.Listbox(left, exportselection=False, width=30, font=("Segoe UI", 10))
        sb = ttk.Scrollbar(left, orient="vertical", command=self.cat_listbox.yview)
        self.cat_listbox.configure(yscrollcommand=sb.set)
        self.cat_listbox.pack(side="left", fill="both", expand=True)
        sb.pack(side="right", fill="y")
        self.cat_listbox.bind("<<ListboxSelect>>", self._on_category_select)
        paned.add(left, weight=1)

        right = ttk.Frame(paned, padding=(8, 0, 0, 0))
        paned.add(right, weight=3)

        self.cat_heading = ttk.Label(right, text="", font=("Segoe UI", 14, "bold"))
        self.cat_heading.pack(anchor="w", pady=(0, 8))

        # Controls
        conv = ttk.LabelFrame(right, text="Convert", padding=12)
        conv.pack(fill="x", pady=(0, 10))

        self.from_val_var = tk.StringVar(value="1")
        self.from_val_var.trace_add("write", lambda *_: self._recalc())
        self.to_val_var = tk.StringVar(value="")
        self.from_unit_var = tk.StringVar()
        self.to_unit_var = tk.StringVar()
        self.prec_var = tk.StringVar(value="auto")
        self.sci_var = tk.BooleanVar(value=False)

        ttk.Label(conv, text="From:").grid(row=0, column=0, sticky="w")
        ttk.Entry(conv, textvariable=self.from_val_var, font=("Consolas", 13, "bold"), width=18).grid(row=1, column=0, sticky="ew", padx=(0, 6))
        self.from_cb = ttk.Combobox(conv, textvariable=self.from_unit_var, state="readonly", width=26)
        self.from_cb.grid(row=2, column=0, sticky="ew", padx=(0, 6), pady=(6, 0))
        self.from_cb.bind("<<ComboboxSelected>>", lambda *_: self._recalc())

        ttk.Button(conv, text="⇄ Swap", command=self._swap_units, width=9).grid(row=1, column=1, padx=6)

        ttk.Label(conv, text="To:").grid(row=0, column=2, sticky="w")
        ttk.Entry(conv, textvariable=self.to_val_var, state="readonly", font=("Consolas", 13, "bold"), width=18).grid(row=1, column=2, sticky="ew", padx=(6, 0))
        self.to_cb = ttk.Combobox(conv, textvariable=self.to_unit_var, state="readonly", width=26)
        self.to_cb.grid(row=2, column=2, sticky="ew", padx=(6, 0), pady=(6, 0))
        self.to_cb.bind("<<ComboboxSelected>>", lambda *_: self._recalc())

        conv.columnconfigure(0, weight=1)
        conv.columnconfigure(2, weight=1)

        opts = ttk.Frame(conv)
        opts.grid(row=3, column=0, columnspan=3, sticky="ew", pady=(10, 0))
        ttk.Label(opts, text="Precision:").pack(side="left")
        prec_cb = ttk.Combobox(opts, textvariable=self.prec_var, values=["auto", "2", "4", "6", "8", "10", "12"], state="readonly", width=6)
        prec_cb.pack(side="left", padx=(4, 12))
        prec_cb.bind("<<ComboboxSelected>>", lambda *_: self._recalc())
        ttk.Checkbutton(opts, text="Scientific notation", variable=self.sci_var, command=self._recalc).pack(side="left")
        ttk.Button(opts, text="Copy Result", command=self._copy_result).pack(side="right")

        self.formula_lbl = ttk.Label(right, text="", font=("Consolas", 10))
        self.formula_lbl.pack(anchor="w", pady=(0, 8))

        # All units table
        tbl_frame = ttk.LabelFrame(right, text="All Units in Category (double-click row to copy)", padding=6)
        tbl_frame.pack(fill="both", expand=True)

        self.tree = ttk.Treeview(tbl_frame, columns=("unit", "sym", "value"), show="headings", height=12)
        self.tree.heading("unit", text="Unit")
        self.tree.heading("sym", text="Symbol")
        self.tree.heading("value", text="Converted Value")
        self.tree.column("unit", width=210)
        self.tree.column("sym", width=100, anchor="center")
        self.tree.column("value", width=220, anchor="e")
        tsb = ttk.Scrollbar(tbl_frame, orient="vertical", command=self.tree.yview)
        self.tree.configure(yscrollcommand=tsb.set)
        self.tree.pack(side="left", fill="both", expand=True)
        tsb.pack(side="right", fill="y")
        self.tree.bind("<Double-1>", self._copy_tree_row)

        self.filtered_cats: list[dict] = []
        self.active_cat: dict | None = None
        self.unit_label_to_id: dict[str, str] = {}

    def _on_branch_change(self) -> None:
        key = self.branch_var.get()
        self.branch_lbl.configure(text=f"Showing: {BRANCH_LABELS[key]}")
        self._populate_categories()

    def _populate_categories(self) -> None:
        branch = self.branch_var.get()
        q = self.search_var.get().strip().lower()
        self.filtered_cats = []
        for cat in CATEGORIES:
            if branch != "all" and branch not in cat["branches"]:
                continue
            if q:
                in_cat = q in cat["name"].lower()
                in_units = any(q in u[1].lower() or q in u[2].lower() or q in u[0].lower() for u in cat["units"])
                if not (in_cat or in_units):
                    continue
            self.filtered_cats.append(cat)

        self.cat_listbox.delete(0, "end")
        for cat in self.filtered_cats:
            self.cat_listbox.insert("end", cat["name"])

        if self.filtered_cats:
            self.cat_listbox.selection_set(0)
            self._load_category(self.filtered_cats[0])

    def _on_category_select(self, _event=None) -> None:
        sel = self.cat_listbox.curselection()
        if sel:
            self._load_category(self.filtered_cats[sel[0]])

    def _load_category(self, cat: dict) -> None:
        self.active_cat = cat
        branches = " · ".join(BRANCH_LABELS[b] for b in cat["branches"])
        self.cat_heading.configure(text=f"{cat['name']}  ({branches})")
        labels = []
        self.unit_label_to_id = {}
        id_to_label = {}
        for u in cat["units"]:
            lbl = f"{u[1]} ({u[2]})"
            labels.append(lbl)
            self.unit_label_to_id[lbl] = u[0]
            id_to_label[u[0]] = lbl
        self.from_cb["values"] = labels
        self.to_cb["values"] = labels
        self.from_unit_var.set(id_to_label[cat["default_from"]])
        self.to_unit_var.set(id_to_label[cat["default_to"]])
        self._recalc()

    def _swap_units(self) -> None:
        f = self.from_unit_var.get()
        t = self.to_unit_var.get()
        self.from_unit_var.set(t)
        self.to_unit_var.set(f)
        self._recalc()

    def _recalc(self) -> None:
        cat = self.active_cat
        if not cat:
            return
        fid = self.unit_label_to_id.get(self.from_unit_var.get())
        tid = self.unit_label_to_id.get(self.to_unit_var.get())
        if not fid or not tid:
            return

        prec = self.prec_var.get()
        sci = self.sci_var.get()
        raw = self.from_val_var.get().strip().replace(",", "")
        try:
            val = float(raw)
        except ValueError:
            val = math.nan

        if math.isfinite(val):
            out = convert_value(cat, val, fid, tid)
            self.to_val_var.set(format_number(out, prec, sci))
        else:
            self.to_val_var.set("")

        u_map = {u[0]: u for u in cat["units"]}
        one = convert_value(cat, 1.0, fid, tid)
        self.formula_lbl.configure(
            text=f"1 {u_map[fid][2]} = {format_number(one, prec, sci)} {u_map[tid][2]}"
            + ("   (nonlinear scale)" if cat.get("nonlinear") else "")
        )

        self.tree.delete(*self.tree.get_children())
        for u in cat["units"]:
            r = convert_value(cat, val, fid, u[0]) if math.isfinite(val) else math.nan
            self.tree.insert("", "end", values=(u[1], u[2], format_number(r, prec, sci)))

    def _copy_text(self, text: str) -> None:
        self.clipboard_clear()
        self.clipboard_append(text)

    def _copy_result(self) -> None:
        val = self.to_val_var.get()
        if not val or not self.active_cat:
            return
        tid = self.unit_label_to_id[self.to_unit_var.get()]
        sym = next(u[2] for u in self.active_cat["units"] if u[0] == tid)
        self._copy_text(f"{val} {sym}")

    def _copy_tree_row(self, _event=None) -> None:
        sel = self.tree.selection()
        if not sel:
            return
        _name, sym, val = self.tree.item(sel[0], "values")
        if val != "—":
            self._copy_text(f"{val} {sym}")

    # -------------------- Tab 2: CS Number Bases --------------------
    def _build_base_tab(self) -> None:
        tab = ttk.Frame(self.notebook, padding=16)
        self.notebook.add(tab, text="  CS Number Bases  ")

        ttk.Label(tab, text="Exact Arbitrary-Precision Number Base Converter", font=("Segoe UI", 13, "bold")).pack(anchor="w", pady=(0, 12))

        self.base_vars = {
            2: tk.StringVar(value="101010"),
            8: tk.StringVar(value="52"),
            10: tk.StringVar(value="42"),
            16: tk.StringVar(value="2A"),
        }
        self._base_updating = False

        grid = ttk.Frame(tab)
        grid.pack(fill="x")
        labels = [(2, "Binary (Base 2)"), (8, "Octal (Base 8)"), (10, "Decimal (Base 10)"), (16, "Hexadecimal (Base 16)")]
        for i, (base, title) in enumerate(labels):
            box = ttk.LabelFrame(grid, text=title, padding=10)
            box.grid(row=i // 2, column=i % 2, sticky="ew", padx=6, pady=6)
            ent = ttk.Entry(box, textvariable=self.base_vars[base], font=("Consolas", 14, "bold"))
            ent.pack(side="left", fill="x", expand=True)
            ttk.Button(box, text="Copy", width=6, command=lambda b=base: self._copy_text(self.base_vars[b].get())).pack(side="right", padx=(6, 0))
            self.base_vars[base].trace_add("write", lambda *_args, b=base: self._update_bases(b))

        grid.columnconfigure(0, weight=1)
        grid.columnconfigure(1, weight=1)

        self.base_err_lbl = ttk.Label(tab, text="", foreground="#dc2626", font=("Segoe UI", 9, "bold"))
        self.base_err_lbl.pack(anchor="w", pady=(8, 4))
        self.base_info_lbl = ttk.Label(tab, text="", font=("Consolas", 10))
        self.base_info_lbl.pack(anchor="w", pady=(4, 0))
        self._update_bases(10)

    def _update_bases(self, src_base: int) -> None:
        if self._base_updating:
            return
        self._base_updating = True
        try:
            raw = self.base_vars[src_base].get().strip().replace(" ", "").replace("_", "")
            self.base_err_lbl.configure(text="")
            if not raw:
                for b, v in self.base_vars.items():
                    if b != src_base:
                        v.set("")
                self.base_info_lbl.configure(text="Enter an integer in any base.")
                return
            n = int(raw, src_base)
            if src_base != 2:
                self.base_vars[2].set(f"{n:b}")
            if src_base != 8:
                self.base_vars[8].set(f"{n:o}")
            if src_base != 10:
                self.base_vars[10].set(str(n))
            if src_base != 16:
                self.base_vars[16].set(f"{n:X}")
            bits = max(1, abs(n).bit_length())
            nbytes = (bits + 7) // 8
            self.base_info_lbl.configure(
                text=f"Grouped binary: {group_binary(f'{n:b}')}\nMagnitude width: {bits} bit(s) ({nbytes} byte(s))"
            )
        except ValueError:
            self.base_err_lbl.configure(text=f"Invalid input for base {src_base}")
        finally:
            self._base_updating = False

    # -------------------- Tab 3: Civil Steel & Concrete --------------------
    def _build_civil_tab(self) -> None:
        tab = ttk.Frame(self.notebook, padding=16)
        self.notebook.add(tab, text="  Civil Steel & Concrete  ")

        # Rebar
        rebar = ttk.LabelFrame(tab, text="Steel Rebar Weight Calculator  (w = d² / 162.162 kg/m)", padding=12)
        rebar.pack(fill="x", pady=(0, 12))

        self.r_dia = tk.StringVar(value="12")
        self.r_len = tk.StringVar(value="12")
        self.r_qty = tk.StringVar(value="10")
        for v in (self.r_dia, self.r_len, self.r_qty):
            v.trace_add("write", lambda *_: self._calc_rebar())

        for col, (lbl, var) in enumerate([("Diameter (mm)", self.r_dia), ("Length/bar (m)", self.r_len), ("Quantity", self.r_qty)]):
            ttk.Label(rebar, text=lbl).grid(row=0, column=col, sticky="w", padx=6)
            ttk.Entry(rebar, textvariable=var, width=16, font=("Consolas", 11)).grid(row=1, column=col, sticky="ew", padx=6, pady=(2, 8))
            rebar.columnconfigure(col, weight=1)

        self.rebar_out = ttk.Label(rebar, text="", font=("Consolas", 10, "bold"))
        self.rebar_out.grid(row=2, column=0, columnspan=3, sticky="w", padx=6)

        # Concrete Mix
        conc = ttk.LabelFrame(tab, text="Concrete Mix Estimator  (OPC 1440 kg/m³, 50 kg bags)", padding=12)
        conc.pack(fill="x")

        self.c_l = tk.StringVar(value="5")
        self.c_w = tk.StringVar(value="4")
        self.c_d = tk.StringVar(value="0.15")
        self.c_grade = tk.StringVar(value="M20 (1:1.5:3)")
        self.c_dry = tk.StringVar(value="1.54")
        self.c_wc = tk.StringVar(value="0.50")

        fields = [
            ("Length (m)", self.c_l), ("Width (m)", self.c_w), ("Depth (m)", self.c_d),
            ("Dry Factor", self.c_dry), ("W/C Ratio", self.c_wc),
        ]
        for col, (lbl, var) in enumerate(fields):
            ttk.Label(conc, text=lbl).grid(row=0, column=col, sticky="w", padx=4)
            ttk.Entry(conc, textvariable=var, width=12, font=("Consolas", 11)).grid(row=1, column=col, sticky="ew", padx=4, pady=(2, 8))
            var.trace_add("write", lambda *_: self._calc_concrete())
            conc.columnconfigure(col, weight=1)

        ttk.Label(conc, text="Mix Grade").grid(row=0, column=5, sticky="w", padx=4)
        gcb = ttk.Combobox(
            conc, textvariable=self.c_grade, state="readonly", width=15,
            values=["M10 (1:3:6)", "M15 (1:2:4)", "M20 (1:1.5:3)", "M25 (1:1:2)"],
        )
        gcb.grid(row=1, column=5, sticky="ew", padx=4, pady=(2, 8))
        gcb.bind("<<ComboboxSelected>>", lambda *_: self._calc_concrete())

        self.conc_out = ttk.Label(conc, text="", font=("Consolas", 10, "bold"), justify="left")
        self.conc_out.grid(row=2, column=0, columnspan=6, sticky="w", padx=4, pady=(4, 0))

        self._calc_rebar()
        self._calc_concrete()

    def _calc_rebar(self) -> None:
        try:
            d, L, n = float(self.r_dia.get()), float(self.r_len.get()), float(self.r_qty.get())
            if d < 0 or L < 0 or n < 0:
                raise ValueError
            unit_wt = (d * d) / 162.162
            total_len = L * n
            total_kg = unit_wt * total_len
            self.rebar_out.configure(
                text=f"Unit wt: {unit_wt:.3f} kg/m   |   Total len: {total_len:.2f} m ({total_len / FT:.2f} ft)   |   "
                     f"Total wt: {total_kg:.2f} kg ({total_kg / 1000:.4f} t, {total_kg / LB:.2f} lb)"
            )
        except ValueError:
            self.rebar_out.configure(text="Enter valid non-negative numbers.")

    def _calc_concrete(self) -> None:
        try:
            L, W, D = float(self.c_l.get()), float(self.c_w.get()), float(self.c_d.get())
            dry_f, wc = float(self.c_dry.get()), float(self.c_wc.get())
            if min(L, W, D, dry_f, wc) < 0 or dry_f <= 0:
                raise ValueError
            ratio_str = self.c_grade.get().split("(")[1].rstrip(")")
            c_p, s_p, a_p = [float(x) for x in ratio_str.split(":")]
            tot = c_p + s_p + a_p
            wet = L * W * D
            dry = wet * dry_f
            c_vol = dry * (c_p / tot)
            c_kg = c_vol * 1440.0
            bags = c_kg / 50.0
            s_vol = dry * (s_p / tot)
            a_vol = dry * (a_p / tot)
            water = c_kg * wc
            ft3 = 1.0 / (FT ** 3)
            self.conc_out.configure(
                text=f"Wet vol: {wet:.3f} m³ ({wet * ft3:.2f} ft³)   |   Dry vol: {dry:.3f} m³\n"
                     f"Cement:  {bags:.2f} bags ({c_kg:.1f} kg, buy {math.ceil(bags)})   |   Water: {water:.1f} L\n"
                     f"Sand:    {s_vol:.3f} m³ ({s_vol * ft3:.2f} ft³)   |   Coarse Agg.: {a_vol:.3f} m³ ({a_vol * ft3:.2f} ft³)"
            )
        except ValueError:
            self.conc_out.configure(text="Enter valid non-negative numbers.")


if __name__ == "__main__":
    app = EngiConvertApp()
    app.mainloop()
