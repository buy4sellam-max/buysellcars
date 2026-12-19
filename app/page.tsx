"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { supabase } from "../lib/supabase";
import { TRANSLATIONS, type Language } from "../lib/translations";
import type { User } from "@supabase/supabase-js";
import { addWatermarkToImage } from "../lib/watermark";
import {
  DEFAULT_LISTING_EXTRA,
  ListingExtraFields,
  normalizeOemCode,
} from "../types/listing";
import { ListingExtraFieldsSection } from "../components/ListingExtraFieldsSection";
import { ListingPreviewModal } from "../components/ListingPreviewModal";

interface Car {
  id: number;
  created_at?: string;
  vehicle_type?: "car" | "motorcycle";
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  mileage_unit?: "կմ" | "մղոն";
  fuel: string;
  engine_volume?: string;
  color?: string;
  interior_color?: string;
  headlights?: string;
  wheels?: string;
  exchange?: boolean;
  transmission: string;
  currency?: "$" | "֏";
  features?: string[];
  gas_equipment?: string;
  drivetrain?: string;
  location: string;
  image_url: string;
  images?: string[];
  description: string;
  phone: string;
  has_whatsapp?: boolean;
  has_viber?: boolean;
  vin?: string;
  status?: string;
  user_id?: string;
  body_type?: string;
  steering?: string;
  customs_cleared?: boolean;
  seller_name?: string;
  seller_avatar?: string;
  is_top?: boolean;
  top_until?: string | null;
  clicks_count?: number;
  listing_type?: ListingExtraFields["listing_type"];
  condition?: ListingExtraFields["condition"];
  show_vin?: boolean;
  availability?: ListingExtraFields["availability"];
  region?: string | null;
  city?: string | null;
  is_exchangeable?: boolean;
  damage_zones?: string[];
  engine_starts?: boolean | null;
  is_drivable?: boolean | null;
  interior_material?: string | null;
  sunroof_type?: string | null;
  comfort_features?: string[];
  part_category?: string | null;
  oem_code?: string | null;
  oem_code_norm?: string | null;
  sku?: string | null;
  part_condition?: ListingExtraFields["part_condition"];
  compatible_makes?: string[];
  compatible_models?: string[];
  year_from?: number | null;
  year_to?: number | null;
  stock_qty?: number;
  delivery_available?: boolean;
}

type AdPlacement = "top" | "feed" | "left" | "left_1" | "left_2" | "right" | "right_1" | "right_2";
interface AdBanner {
  id: number;
  created_at?: string;
  title: string;
  subtitle?: string;
  phone?: string;
  image_url?: string;
  image_urls?: string[];
  link_url?: string;
  placement: AdPlacement;
  is_active: boolean;
  expires_at?: string | null;
  sort_order?: number;
  clicks_count?: number;
}

interface ChatMessage {
  id: number;
  created_at: string;
  car_id: number;
  sender_id: string;
  sender_name: string;
  receiver_id: string;
  receiver_name: string;
  content: string;
  is_read: boolean;
}

interface ConversationThread {
  key: string;
  carId: number;
  carTitle: string;
  carImage: string;
  otherUserId: string;
  otherUserName: string;
  lastMessage: string;
  lastTime: string;
  unreadCount: number;
}

interface SellerFilter {
  userId?: string;
  phone: string;
  location?: string;
  name?: string;
  avatar?: string;
}

const ADMIN_EMAIL = "buy4sell.am@gmail.com";
const ADMIN_PHONE = "+37433412444";
const ADMIN_PHONE_DISPLAY = "+37433412444";

const ENGINE_VOLUMES = [
  "0.1", "0.2", "0.25", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9",
  "1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9",
  "2.0", "2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9",
  "3.0", "3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9",
  "4.0", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8", "4.9",
  "5.0", "5.2", "5.3", "5.4", "5.5", "5.6", "5.7", "5.8", "6.0", "6.2",
  "6.3", "6.4", "6.5", "6.6", "6.7", "6.8", "7.0+", "Էլեկտրական"
];

const EXTERIOR_COLORS = [
  "Սև",
  "Սպիտակ",
  "Արծաթագույն",
  "Մոխրագույն",
  "Կարմիր",
  "Կապույտ",
  "Երկնագույն",
  "Կանաչ",
  "Դեղին",
  "Շագանակագույն",
  "Ոսկեգույն",
  "Նարնջագույն",
  "Մանուշակագույն",
];

const INTERIOR_COLORS = [
  "Սև",
  "Բեժ",
  "Սպիտակ",
  "Մոխրագույն",
  "Շագանակագույն",
  "Կարմիր",
];

const COLOR_HEX_MAP: Record<string, string> = {
  "Սև": "#111827",
  "Սպիտակ": "#FFFFFF",
  "Արծաթագույն": "#CBD5E1",
  "Մոխրագույն": "#64748B",
  "Կապույտ": "#2563EB",
  "Երկնագույն": "#38BDF8",
  "Կարմիր": "#DC2626",
  "Բորդո": "#7F1D1D",
  "Կանաչ": "#16A34A",
  "Շագանակագույն": "#78350F",
  "Բեժ": "#E7D5B8",
  "Ոսկեգույն": "#D97706",
  "Դեղին": "#EAB308",
  "Նարնջագույն": "#EA580C",
  "Մանուշակագույն": "#7C3AED",
  "Համակցված": "linear-gradient(135deg, #111827 50%, #DC2626 50%)",
};

const HEADLIGHT_TYPES = ["LED", "Քսենոն", "Հալոգեն", "Լազերային"];

const WHEEL_SIZES = ["R14", "R15", "R16", "R17", "R18", "R19", "R20", "R21", "R22"];

const CAR_FEATURES = [
  "Լյուկ",
  "Պանորամային տանիք",
  "Կաշվեպատ սրահ",
  "Նստատեղերի տաքացում",
  "Նստատեղերի հովացում",
  "Հետևի տեսախցիկ",
  "360° տեսախցիկ",
  "Պարկտրոնիկ",
  "Կրուիզ կոնտրոլ",
  "Անբանալի մուտք (Start/Stop)",
];

const CAR_MODELS_BY_MAKE: Record<string, string[]> = {
  Toyota: [
    "Camry", "Corolla", "RAV4", "Prius", "Prius C", "Prius V", "Land Cruiser",
    "Land Cruiser Prado", "Highlander", "C-HR", "Avalon", "Yaris", "Sienna",
    "Tacoma", "Tundra", "4Runner", "Venza", "Sequoia", "bZ4X", "Supra",
    "GR86", "GT86", "Celica", "Matrix", "FJ Cruiser", "Alphard", "Vellfire",
    "Hilux", "Fortuner", "Crown", "Mark II", "Chaser", "Estima", "Noah",
    "Voxy", "Auris", "Avensis", "Corolla Cross", "Grand Highlander", "Mirai"
  ],
  Nissan: [
    "Altima", "Sentra", "Versa", "Maxima", "Rogue", "Rogue Sport", "Kicks",
    "Murano", "Pathfinder", "Armada", "Juke", "Qashqai", "X-Trail", "Tiida",
    "Teana", "Note", "Patrol", "Leaf", "Ariya", "Frontier", "Titan",
    "Skyline", "GT-R", "350Z", "370Z", "Z", "Almera", "Primera", "Micra",
    "Terrano", "Navara", "Elgrand", "Serena", "Cube", "Quest", "NV200"
  ],
  BMW: [
    "1 Series", "2 Series", "3 Series", "4 Series", "5 Series", "6 Series",
    "7 Series", "8 Series", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "XM",
    "i3", "i4", "i5", "i7", "i8", "iX", "iX1", "iX3", "M2", "M3", "M4",
    "M5", "M6", "M8", "Z3", "Z4"
  ],
  "Mercedes-Benz": [
    "A-Class", "B-Class", "C-Class", "E-Class", "S-Class", "CLA", "CLS",
    "CLK", "CL-Class", "GLA", "GLB", "GLC", "GLE", "GLS", "GL-Class",
    "ML-Class", "G-Class", "GLK", "EQA", "EQB", "EQC", "EQE", "EQS", "EQV",
    "SL", "SLC", "SLK", "AMG GT", "Maybach S-Class", "Maybach GLS",
    "Sprinter", "Vito", "V-Class", "Viano", "Citan", "X-Class",
    "Actros", "Atego", "Axor", "Arocs", "Vario", "Tourismo", "Travego", "Citaro"
  ],
  Hyundai: [
    "Elantra", "Sonata", "Tucson", "Santa Fe", "Santa Cruz", "Accent",
    "Kona", "Palisade", "Veloster", "Ioniq", "Ioniq 5", "Ioniq 6", "Creta",
    "Solaris", "Venue", "Azera", "Genesis", "i10", "i20", "i30", "i40",
    "ix35", "ix55", "Getz", "Matrix", "Staria", "H-1", "Starex", "Grandeur",
    "Porter", "HD65", "HD72", "HD78", "HD120", "Mighty", "County", "Universe", "Aero Town"
  ],
  Kia: [
    "Rio", "Optima", "K5", "K3", "K7", "K8", "K9", "Sportage", "Sorento",
    "Forte", "Soul", "Seltos", "Cerato", "Ceed", "ProCeed", "Carnival",
    "Sedona", "Stinger", "Telluride", "Niro", "EV6", "EV9", "Picanto",
    "Mohave", "Cadenza", "Carens", "Bongo"
  ],
  Honda: [
    "Civic", "Accord", "CR-V", "HR-V", "Pilot", "Fit", "Jazz", "Odyssey",
    "Insight", "Ridgeline", "Passport", "Crosstour", "Clarity", "Element",
    "CR-Z", "S2000", "Prelude", "Stepwgn", "Freed", "e:NS1", "e:NP1", "Prologue"
  ],
  Ford: [
    "Focus", "Fusion", "Mustang", "Mustang Mach-E", "Escape", "Explorer",
    "Edge", "F-150", "F-250", "F-350", "F-450", "Ranger", "Maverick", "Bronco",
    "Bronco Sport", "Fiesta", "Mondeo", "Transit", "Transit Connect", "Tourneo",
    "E-Series", "Taurus", "Expedition", "EcoSport", "Flex", "C-Max", "Kuga", "Galaxy", "S-Max"
  ],
  Chevrolet: [
    "Cruze", "Malibu", "Equinox", "Camaro", "Corvette", "Tahoe", "Trax",
    "Trailblazer", "Impala", "Spark", "Aveo", "Sonic", "Suburban", "Volt",
    "Bolt EV", "Bolt EUV", "Traverse", "Blazer", "Silverado", "Colorado",
    "Captiva", "Epica", "Lacetti", "Niva", "Express"
  ],
  Lexus: [
    "ES", "IS", "GS", "LS", "RX", "NX", "UX", "GX", "LX", "CT", "RC", "LC",
    "RZ", "TX", "SC", "HS"
  ],
  Audi: [
    "A1", "A3", "A4", "A5", "A6", "A7", "A8", "S3", "S4", "S5", "S6", "S7",
    "S8", "RS3", "RS4", "RS5", "RS6", "RS7", "RS Q8", "Q2", "Q3",
    "Q4 e-tron", "Q5", "Q7", "Q8", "TT", "R8", "e-tron", "e-tron GT", "Allroad"
  ],
  Volkswagen: [
    "Jetta", "Passat", "Passat CC", "CC", "Golf", "Tiguan", "Touareg",
    "Polo", "Arteon", "Atlas", "Atlas Cross Sport", "Taos", "Caddy",
    "Transporter", "Caravelle", "Multivan", "Crafter", "LT", "Scirocco", "Beetle",
    "Phaeton", "Sharan", "Touran", "T-Roc", "T-Cross", "Amarok",
    "ID.3", "ID.4", "ID.5", "ID.6", "ID.7", "ID. Buzz"
  ],
  Mazda: [
    "Mazda 2", "Mazda 3", "Mazda 5", "Mazda 6", "CX-3", "CX-30", "CX-5",
    "CX-50", "CX-60", "CX-7", "CX-70", "CX-8", "CX-9", "CX-90", "MX-5",
    "MX-30", "RX-7", "RX-8", "Tribute", "BT-50"
  ],
  Subaru: [
    "Impreza", "Legacy", "Forester", "Outback", "Crosstrek", "XV", "WRX",
    "WRX STI", "Ascent", "BRZ", "Levorg", "Tribeca", "Solterra", "Baja"
  ],
  Mitsubishi: [
    "Lancer", "Lancer Evolution", "Outlander", "Outlander Sport", "ASX",
    "Pajero", "Pajero Sport", "Pajero Mini", "Montero", "Montero Sport",
    "Eclipse", "Eclipse Cross", "Galant", "Colt", "L200", "Triton",
    "Grandis", "Space Star", "Delica", "Mirage"
  ],
  Infiniti: [
    "Q30", "Q40", "Q45", "Q50", "Q60", "Q70", "QX30", "QX50", "QX55",
    "QX56", "QX60", "QX70", "QX80", "G25", "G35", "G37", "M35", "M37",
    "M45", "M56", "EX35", "EX37", "FX35", "FX37", "FX45", "FX50", "JX35"
  ],
  Porsche: [
    "Cayenne", "Macan", "Panamera", "911", "Taycan", "718 Boxster",
    "718 Cayman", "Boxster", "Cayman", "918 Spyder"
  ],
  "Land Rover": [
    "Range Rover", "Range Rover Sport", "Range Rover Evoque",
    "Range Rover Velar", "Discovery", "Discovery Sport", "Defender", "Freelander"
  ],
  Jeep: [
    "Grand Cherokee", "Cherokee", "Wrangler", "Compass", "Renegade",
    "Gladiator", "Patriot", "Liberty", "Commander", "Wagoneer", "Grand Wagoneer"
  ],
  Tesla: [
    "Model 3", "Model Y", "Model S", "Model X", "Cybertruck", "Roadster"
  ],
  Polestar: [
    "Polestar 1", "Polestar 2", "Polestar 3", "Polestar 4"
  ],
  Rivian: [
    "R1T", "R1S"
  ],
  Lucid: [
    "Air", "Gravity"
  ],
  BYD: [
    "Song Plus", "Song Pro", "Song L", "Han", "Tang", "Seal", "Seal U",
    "Dolphin", "Yuan Plus", "Yuan Up", "Atto 3", "Qin Plus", "Qin L",
    "Chazor", "Destroyer 05", "Seagull", "Leopard 5", "Leopard 8", "Denza D9"
  ],
  Zeekr: [
    "001", "007", "009", "X", "7X", "Mix"
  ],
  "Li Auto": [
    "L6", "L7", "L8", "L9", "Mega", "One"
  ],
  Geely: [
    "Coolray", "Monjaro", "Tugella", "Atlas", "Atlas Pro", "Emgrand",
    "Geometry C", "Geometry E", "Okavango", "Preface", "Starray", "Galaxy L7", "Galaxy E8"
  ],
  Changan: [
    "UNI-K", "UNI-T", "UNI-V", "UNI-Z", "CS35 Plus", "CS55 Plus", "CS75 Plus",
    "CS85", "CS95", "Deepal S7", "Deepal SL03", "Deepal G318", "Alsvin", "Eado", "Hunter"
  ],
  Chery: [
    "Tiggo 2", "Tiggo 3", "Tiggo 4 Pro", "Tiggo 7 Pro", "Tiggo 8 Pro",
    "Tiggo 8 Pro Max", "Tiggo 9", "Arrizo 5", "Arrizo 6", "Arrizo 8", "Omoda C5", "Jaecoo J7"
  ],
  Haval: [
    "Jolion", "F7", "F7x", "H6", "H9", "Dargo", "M6", "Poer"
  ],
  Tank: [
    "300", "400", "500", "700"
  ],
  Jetour: [
    "Dashing", "X70", "X70 Plus", "X90 Plus", "T2", "Traveler"
  ],
  Hongqi: [
    "E-HS9", "H5", "H6", "H9", "HS3", "HS5", "HS7", "E-QM5"
  ],
  Voyah: [
    "Free", "Dream", "Passion"
  ],
  Nio: [
    "ES6", "ES7", "ES8", "EC6", "EC7", "ET5", "ET7", "ET9"
  ],
  XPeng: [
    "P7", "P5", "G6", "G9", "X9"
  ],
  Leapmotor: [
    "C10", "C11", "C01", "T03"
  ],
  Avatr: [
    "11", "12", "07"
  ],
  Xiaomi: [
    "SU7", "SU7 Max", "YU7"
  ],
  Dongfeng: [
    "Shine", "Mage", "Huge", "Forthing T5 EVO", "Forthing M4", "Rich 6"
  ],
  GAC: [
    "GS3", "GS4", "GS8", "Empow", "Emkoo", "Aion S", "Aion Y", "Aion V"
  ],
  JAC: [
    "JS4", "JS6", "J7", "T6", "T8 Pro"
  ],
  Dodge: [
    "Charger", "Challenger", "Durango", "Journey", "Ram 1500", "Dart",
    "Hornet", "Caliber", "Avenger", "Nitro", "Grand Caravan", "Viper"
  ],
  RAM: [
    "1500", "2500", "3500", "ProMaster", "ProMaster City"
  ],
  Chrysler: [
    "300", "300C", "200", "Pacifica", "Town & Country", "Sebring", "PT Cruiser", "Voyager"
  ],
  Cadillac: [
    "Escalade", "Escalade ESV", "XT4", "XT5", "XT6", "CT4", "CT5", "CT6",
    "ATS", "CTS", "STS", "SRX", "XTS", "Lyriq"
  ],
  GMC: [
    "Yukon", "Yukon XL", "Terrain", "Acadia", "Sierra 1500", "Sierra 2500",
    "Canyon", "Savana", "Hummer EV"
  ],
  Buick: [
    "Encore", "Encore GX", "Envision", "Enclave", "LaCrosse", "Regal", "Verano"
  ],
  Acura: [
    "MDX", "RDX", "TLX", "ILX", "Integra", "TL", "TSX", "RL", "RLX", "ZDX", "NSX"
  ],
  Genesis: [
    "G70", "G80", "G90", "GV60", "GV70", "GV80", "Coupe"
  ],
  Volvo: [
    "S40", "S60", "S80", "S90", "XC40", "XC60", "XC70", "XC90", "V40",
    "V60", "V70", "V90", "C30", "C40", "EX30", "EX90"
  ],
  Skoda: [
    "Octavia", "Superb", "Kodiaq", "Karoq", "Kamiq", "Rapid", "Fabia",
    "Scala", "Yeti", "Enyaq"
  ],
  Renault: [
    "Duster", "Logan", "Sandero", "Stepway", "Megane", "Arkana", "Kaptur",
    "Koleos", "Clio", "Fluence", "Scenic", "Laguna", "Talisman", "Kangoo",
    "Trafic", "Master", "Zoe", "Twizy"
  ],
  Peugeot: [
    "107", "206", "207", "208", "301", "307", "308", "407", "408", "508",
    "2008", "3008", "4007", "5008", "Partner", "Rifter", "Boxer", "Expert"
  ],
  Citroen: [
    "C1", "C3", "C4", "C4 Cactus", "C5", "C5 Aircross", "Berlingo", "Jumper", "Jumpy", "DS3", "DS4", "DS5"
  ],
  Opel: [
    "Astra", "Vectra", "Zafira", "Corsa", "Insignia", "Mokka", "Grandland",
    "Crossland", "Meriva", "Omega", "Frontera", "Vivaro", "Movano", "Combo"
  ],
  Suzuki: [
    "Vitara", "Grand Vitara", "SX4", "S-Cross", "Jimny", "Swift", "Baleno",
    "Ignis", "Kizashi", "XL7", "Alto", "Samurai"
  ],
  Mini: [
    "Cooper", "Cooper S", "Countryman", "Clubman", "Paceman", "Roadster"
  ],
  Jaguar: [
    "F-Pace", "E-Pace", "XE", "XF", "XJ", "F-Type", "I-Pace", "S-Type", "X-Type"
  ],
  Lincoln: [
    "Navigator", "Aviator", "Corsair", "Nautilus", "MKZ", "MKX", "MKC", "MKS", "Continental", "Town Car"
  ],
  Fiat: [
    "500", "500X", "500L", "Tipo", "Punto", "Panda", "Doblo", "Ducato", "124 Spider"
  ],
  "Alfa Romeo": [
    "Giulia", "Stelvio", "Tonale", "Giulietta", "159", "Brera", "4C"
  ],
  Maserati: [
    "Ghibli", "Levante", "Quattroporte", "Grecale", "GranTurismo", "MC20"
  ],
  Bentley: [
    "Continental GT", "Flying Spur", "Bentayga", "Mulsanne"
  ],
  "Rolls-Royce": [
    "Ghost", "Phantom", "Cullinan", "Wraith", "Dawn", "Spectre"
  ],
  Ferrari: [
    "458", "488", "F8", "296 GTB", "SF90", "Roma", "Portofino", "California", "812", "Purosangue"
  ],
  Lamborghini: [
    "Urus", "Huracan", "Aventador", "Revuelto", "Gallardo"
  ],
  Seat: [
    "Leon", "Ibiza", "Ateca", "Arona", "Tarraco", "Altea", "Toledo"
  ],
  Lada: [
    "Niva", "Niva Legend", "Niva Travel", "Vesta", "Granta", "Priora",
    "Kalina", "Largus", "XRAY", "2107", "2106", "2109", "2110", "2114", "2115"
  ],
  GAZ: [
    "Gazelle", "Gazelle Next", "Gazelle Business", "Sobol", "Valdai",
    "Gazon Next", "3307", "3309", "Sadko", "Vector Next", "Volga", "3110", "31105"
  ],
  UAZ: [
    "Patriot", "Hunter", "Bukhanka", "Pickup", "Profi"
  ],
  MAN: [
    "TGX", "TGS", "TGM", "TGL", "TGA", "Lion's Coach", "Lion's City", "Lion's Regio"
  ],
  Scania: [
    "R-Series", "S-Series", "G-Series", "P-Series", "L-Series", "Touring", "Irizar"
  ],
  "Volvo Trucks / Bus": [
    "FH", "FH16", "FM", "FMX", "FE", "FL", "VNL", "VNR", "9700", "9900", "7900"
  ],
  DAF: [
    "XF", "XG", "XG+", "CF", "LF", "XD"
  ],
  Iveco: [
    "Daily", "Eurocargo", "Stralis", "S-Way", "Trakker", "Crossway", "Magelys"
  ],
  "Renault Trucks": [
    "T-Series", "C-Series", "K-Series", "D-Series", "Magnum", "Premium", "Midlum", "Master", "Trafic"
  ],
  Isuzu: [
    "NPR", "NQR", "NLR", "NMR", "FVR", "FSR", "Giga", "Forward", "Elf", "D-Max", "MU-X", "Turquoise"
  ],
  "Mitsubishi Fuso": [
    "Canter", "Fighter", "Super Great", "Rosa"
  ],
  Kamaz: [
    "5490", "54901", "65115", "6520", "5320", "43118", "Compass"
  ],
  MAZ: [
    "5440", "6430", "5340", "4371", "203", "206", "251"
  ],
  PAZ: [
    "3205", "3204", "4234", "Vector"
  ],
  Setra: [
    "S 415", "S 416", "S 417", "S 515", "S 516", "S 517", "S 431 DT", "S 531 DT"
  ],
  Neoplan: [
    "Tourliner", "Cityliner", "Skyliner", "Starliner"
  ],
  Yutong: [
    "ZK6122H9", "ZK6128H", "ZK6119HA", "ZK6938HB", "ZK6852HG", "T12", "T13"
  ],
  Higer: [
    "KLQ6129", "KLQ6119", "KLQ6885", "KLQ6928"
  ],
  "King Long": [
    "XMQ6127", "XMQ6119", "XMQ6900"
  ],
  Bogdan: [
    "A092", "A201", "Isuzu"
  ],
  "Other / Այլ": [
    "Այլ մոդել"
  ]
};

const MOTO_MODELS_BY_MAKE: Record<string, string[]> = {
  Yamaha: [
    "YZF-R1", "YZF-R6", "YZF-R3", "YZF-R7", "YZF-R125", "MT-07", "MT-09",
    "MT-10", "MT-03", "MT-125", "FZ6", "FZ8", "FZ1", "FJR1300", "TMAX",
    "XMAX", "NMAX", "Tenere 700", "Super Tenere 1200", "Tracer 9", "Tracer 7",
    "WR450F", "WR250F", "YZ250F", "YZ450F", "V-Star", "Bolt", "XSR700", "XSR900"
  ],
  Honda: [
    "CBR1000RR", "CBR600RR", "CBR650R", "CBR500R", "CBR300R", "CB1000R",
    "CB650R", "CB500F", "CB500X", "CB300R", "Hornet 750", "Africa Twin",
    "Transalp 750", "Gold Wing", "Rebel 300", "Rebel 500", "Rebel 1100",
    "Shadow 750", "VTX 1300", "VTX 1800", "NC750X", "PCX 150", "Forza 350",
    "X-ADV 750", "CRF450R", "CRF250R", "CRF300L", "Grom"
  ],
  Kawasaki: [
    "Ninja ZX-10R", "Ninja ZX-6R", "Ninja ZX-4RR", "Ninja 400", "Ninja 500",
    "Ninja 650", "Ninja 1000SX", "Ninja H2", "Z900", "Z650", "Z400", "Z1000",
    "Z H2", "Versys 650", "Versys 1000", "Vulcan S", "Vulcan 900", "KLR 650",
    "KX450", "KX250"
  ],
  Suzuki: [
    "GSX-R1000", "GSX-R750", "GSX-R600", "Hayabusa", "GSX-S1000", "GSX-S750",
    "GSX-8S", "SV650", "V-Strom 650", "V-Strom 800", "V-Strom 1050",
    "Boulevard M109R", "Boulevard C50", "Burgman 400", "Burgman 650",
    "DR-Z400", "RM-Z450", "RM-Z250"
  ],
  "BMW Motorrad": [
    "S 1000 RR", "S 1000 R", "S 1000 XR", "M 1000 RR", "R 1250 GS",
    "R 1300 GS", "R 1250 RT", "F 850 GS", "F 900 GS", "F 900 R", "F 900 XR",
    "F 750 GS", "G 310 R", "G 310 GS", "K 1600 GTL", "K 1600 B", "R nineT", "R 18", "CE 04"
  ],
  Ducati: [
    "Panigale V4", "Panigale V2", "Monster", "Multistrada V4", "Multistrada V2",
    "Diavel V4", "XDiavel", "Scrambler", "Streetfighter V4", "Streetfighter V2",
    "Hypermotard 950", "SuperSport 950", "DesertX"
  ],
  KTM: [
    "Duke 125", "Duke 250", "Duke 390", "Duke 790", "Duke 890", "Duke 990",
    "1290 Super Duke R", "1390 Super Duke R", "390 Adventure", "790 Adventure",
    "890 Adventure", "1290 Super Adventure", "EXC 300", "EXC-F 350", "SX-F 450", "RC 390"
  ],
  "Harley-Davidson": [
    "Sportster 883", "Sportster 1200", "Sportster S", "Iron 883", "Forty-Eight",
    "Fat Boy", "Fat Bob", "Street Bob", "Low Rider S", "Breakout",
    "Street Glide", "Road Glide", "Road King", "Electra Glide", "Nightster",
    "Pan America 1250", "V-Rod", "LiveWire"
  ],
  Aprilia: [
    "RSV4", "RS 660", "RS 457", "Tuono V4", "Tuono 660", "Tuareg 660", "SR GT 200", "Shiver 900"
  ],
  Triumph: [
    "Street Triple", "Speed Triple", "Bonneville T100", "Bonneville T120",
    "Tiger 660", "Tiger 900", "Tiger 1200", "Rocket 3", "Trident 660",
    "Scrambler 900", "Scrambler 1200", "Daytona 660"
  ],
  Husqvarna: [
    "Svartpilen 401", "Vitpilen 401", "Norden 901", "701 Supermoto", "701 Enduro", "FE 350", "TE 300"
  ],
  "Royal Enfield": [
    "Classic 350", "Meteor 350", "Hunter 350", "Himalayan 450", "Interceptor 650", "Continental GT 650", "Super Meteor 650"
  ],
  CFMoto: [
    "450SR", "450NK", "300NK", "650NK", "700CL-X", "800NK", "800MT", "450MT", "CForce 625", "CForce 1000"
  ],
  Benelli: [
    "TNT 300", "TNT 600", "TRK 502", "TRK 702", "Leoncino 500", "752S"
  ],
  Bajaj: [
    "Pulsar NS200", "Pulsar N250", "Dominar 400", "Avenger 220", "Boxer 150"
  ],
  Vespa: [
    "GTS 300", "Primavera 150", "Sprint 150", "LX 150"
  ],
  "Other / Այլ": [
    "Այլ մոդել"
  ]
};
const TRUCK_MODELS_BY_MAKE: Record<string, string[]> = {
  "Mercedes-Benz": ["Actros", "Atego", "Axor", "Sprinter", "Vario", "Arocs"],
  MAN: ["TGX", "TGS", "TGM", "TGL", "TGA"],
  Volvo: ["FH", "FM", "FMX", "FL", "FE"],
  Scania: ["R-series", "S-series", "G-series", "P-series"],
  DAF: ["XF", "CF", "LF"],
  Iveco: ["Stralis", "Daily", "Eurocargo", "Trakker"],
  Kamaz: ["5320", "5410", "5511", "65115", "6520", "43118", "5490"],
  MAZ: ["5440", "6430", "5551", "6501", "4370"],
  GAZ: ["GAZelle", "GAZon Next", "Sadko", "3307", "3309"],
  Hyundai: ["HD65", "HD72", "HD78", "HD120", "Porter", "Mighty"],
  Isuzu: ["NPR", "NQR", "NMR", "FVR", "Giga"],
  Howo: ["A7", "T7H", "TX", "371"],
  Shacman: ["F3000", "X3000", "M3000"],
};

const BUS_MODELS_BY_MAKE: Record<string, string[]> = {
  "Mercedes-Benz": ["Sprinter", "Vito", "Tourismo", "Travego", "Citaro", "Intouro", "O405"],
  Ford: ["Transit", "Tourneo"],
  GAZ: ["GAZelle Next", "GAZelle City", "Sobol"],
  PAZ: ["3205", "3204", "Vector Next"],
  Hyundai: ["County", "Universe", "H350", "Aero Town"],
  Higer: ["KLQ6885", "KLQ6928", "KLQ6122", "KLQ6129"],
  Yutong: ["ZK6122", "ZK6852", "ZK6119"],
  MAN: ["Lion's Coach", "Lion's City", "TGE"],
  Setra: ["S 415", "S 515", "S 416", "S 516"],
  Neoplan: ["Tourliner", "Cityliner", "Skyliner"],
  Toyota: ["Coaster", "HiAce"],
  Bogdan: ["A092", "A093"],
};

const DEFAULT_CAR_IMAGE =
  "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80";

const getCarImages = (car: Car): string[] => {
  if (car.images && Array.isArray(car.images) && car.images.length > 0) {
    return car.images;
  }
  if (car.image_url) {
    return [car.image_url];
  }
  return [DEFAULT_CAR_IMAGE];
};

const formatArmenianPhoneInput = (raw: string): string => {
  return raw.replace(/[^\d+]/g, "");
};

const isValidArmenianPhone = (phoneStr: string): boolean => {
  return /^\+374[1-9]\d{7}$/.test(phoneStr.trim());
};

const normalizePhone = (phoneStr: string) => {
  const formatted = formatArmenianPhoneInput(phoneStr);
  return isValidArmenianPhone(formatted)
    ? formatted
    : phoneStr.replace(/[^0-9+]/g, "").trim();
};

const formatInternationalDigits = (phoneStr: string) => {
  let digits = phoneStr.replace(/[^0-9]/g, "");
  if (digits.startsWith("0") && digits.length === 9) {
    digits = "374" + digits.slice(1);
  }
  return digits;
};

const getWhatsAppUrl = (phoneStr: string, car: Car) => {
  const digits = formatInternationalDigits(phoneStr);
  const text = `Բարև ձեզ, հետաքրքրված եմ BuySellCars կայքում տեղադրված ձեր ${car.make} ${car.model} (${car.year} թ., $${car.price.toLocaleString()}) հայտարարությամբ։`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

const getAdminWhatsAppUrl = () => {
  const digits = formatInternationalDigits(ADMIN_PHONE);
  const text = "Բարև ձեզ, հարց ունեմ BuySellCars կայքի հետ կապված։";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

const getUsaOrderWhatsAppUrl = () => {
  const digits = formatInternationalDigits(ADMIN_PHONE);
  const text = "Բարև ձեզ, ցանկանում եմ մեքենա պատվիրել ԱՄՆ-ից BuySellCars-ի օգնությամբ։";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

const getViberUrl = (phoneStr: string) => {
  const digits = formatInternationalDigits(phoneStr);
  return `viber://chat?number=%2B${digits}`;
};

const isSameSeller = (car: Car, seller: SellerFilter) => {
  if (seller.userId && car.user_id) {
    return car.user_id === seller.userId;
  }
  const p1 = normalizePhone(car.phone || "");
  const p2 = normalizePhone(seller.phone || "");
  return p1 !== "" && p1 === p2;
};

const getSellerDisplayName = (car: Car) => {
  return car.seller_name?.trim() || "Վաճառող";
};

const getInitials = (name: string) => {
  const clean = name.trim();
  if (!clean) return "Վ";
  const parts = clean.split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
};

const isPhoneString = (val?: string) => {
  if (!val) return false;
  return /^\+?[0-9\s\-()]{7,}$/.test(val.trim());
};

const extractAdContact = (ad: AdBanner) => {
  const rawLink = (ad.link_url || "").trim();
  const explicitPhone = (ad.phone || "").trim();

  if (explicitPhone) {
    return {
      displayPhone: explicitPhone,
      telHref: `tel:${normalizePhone(explicitPhone)}`,
      externalUrl:
        rawLink && !isPhoneString(rawLink)
          ? rawLink.startsWith("http")
            ? rawLink
            : `https://${rawLink}`
          : "",
    };
  }

  if (isPhoneString(rawLink)) {
    return {
      displayPhone: rawLink,
      telHref: `tel:${normalizePhone(rawLink)}`,
      externalUrl: "",
    };
  }

  return {
    displayPhone: "",
    telHref: "",
    externalUrl: rawLink
      ? rawLink.startsWith("http")
        ? rawLink
        : `https://${rawLink}`
      : "",
  };
};

export default function Home() {
  const [topSlideIndex, setTopSlideIndex] = useState(0);
const [isTopHovered, setIsTopHovered] = useState(false);
const topTouchStartX = useRef<number | null>(null);
const [showFilters, setShowFilters] = useState(false);
const [selectedListingType, setSelectedListingType] = useState<string>("ALL");
const [showAllCategories, setShowAllCategories] = useState(false);
const mobileCatScrollRef = useRef<HTMLDivElement | null>(null);
const [mobileCatPage, setMobileCatPage] = useState(0);
const [mobileCatPausedUntil, setMobileCatPausedUntil] = useState(0);
const desktopCatScrollRef = useRef<HTMLDivElement | null>(null);
const [desktopCatPaused, setDesktopCatPaused] = useState(false);
  const [lang, setLang] = useState<Language>("hy");
  const [isLangModalOpen, setIsLangModalOpen] = useState(false);
  const t = TRANSLATIONS[lang];const [features, setFeatures] = useState<string[]>([]);

  // === ԴՐԱՄԱՊԱՆԱԿ (WALLET) ԵՎ TOP ՓԱԹԵԹՆԵՐ ===
  const [walletUser, setWalletUser] = useState<{ id: string; email?: string } | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [freeTopsLeft, setFreeTopsLeft] = useState<number>(0);
  const [topPackages, setTopPackages] = useState<{ id: number; days: number; price: number }[]>([]);
  const [isTopupModalOpen, setIsTopupModalOpen] = useState(false);
  const [topupAmount, setTopupAmount] = useState<number>(1500);
  const [topupSubmitting, setTopupSubmitting] = useState(false);
  const [topModalCar, setTopModalCar] = useState<Car | null>(null);
  const [buyingTop, setBuyingTop] = useState(false);
  const [userAccountType, setUserAccountType] = useState<string>("regular");
  const [userVipDealerUntil, setUserVipDealerUntil] = useState<string | null>(null);
  const [isServicesModalOpen, setIsServicesModalOpen] = useState(false);
  const [serviceTab, setServiceTab] = useState<"top" | "vip" | "dealer">("top");
  const [selectedTopCarId, setSelectedTopCarId] = useState<number | null>(null);
  const [buyingService, setBuyingService] = useState(false);
  // === ԱԴՄԻՆ ԿԱՌԱՎԱՐՈՒՄ (ՄԻԱՅՆ ԻՄ ԷՋԻ ՀԱՄԱՐ) ===
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminProfiles, setAdminProfiles] = useState<any[]>([]);
  const [adminSearch, setAdminSearch] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
const [listingExtra, setListingExtra] = useState<ListingExtraFields>(
    DEFAULT_LISTING_EXTRA
  );
  const [previewOpen, setPreviewOpen] = useState(false);
  const carFormRef = useRef<HTMLFormElement | null>(null);
  const fetchAdminProfiles = async () => {
    if (!isAdmin) return;
    setAdminLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, phone, email, account_type, max_ads, vip_or_dealer_until, free_tops_left, balance")
      .order("updated_at", { ascending: false });
    if (data) setAdminProfiles(data);
    setAdminLoading(false);
  };

  const updateUserProfile = async (id: string, updates: Record<string, any>) => {
    const { error } = await supabase.from("profiles").update(updates).eq("id", id);
    if (error) {
      alert("Սխալ՝ " + error.message);
    } else {
      setAdminProfiles((prev) => prev.map((u) => (u.id === id ? { ...u, ...updates } : u)));
    }
  };

  const filteredUsers = adminProfiles.filter((u) => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.full_name || "").toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q)
    );
  });
const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Բեռնում ենք օգտատիրոջ բալանսը, free_tops_left-ը և TOP սակագները
  const fetchWalletAndPackages = async (uid: string) => {
    const { data: wData } = await supabase
      .from("profiles")
      .select("balance")
      .eq("id", uid)
      .maybeSingle();

    if (wData) {
      setWalletBalance(wData.balance);
    } else {
      await supabase.from("profiles").insert([{ user_id: uid, balance: 0 }]);
      setWalletBalance(0);
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("free_tops_left, account_type, vip_or_dealer_until")
      .eq("id", uid)
      .maybeSingle();

    setFreeTopsLeft(profileData?.free_tops_left ?? 0);
    setUserAccountType(profileData?.account_type || "regular");
    setUserVipDealerUntil(profileData?.vip_or_dealer_until || null);

    const { data: pkgData } = await supabase
      .from("top_packages")
      .select("id, days, price")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (pkgData) setTopPackages(pkgData);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) {
        setWalletUser({ id: data.user.id, email: data.user.email });
        fetchWalletAndPackages(data.user.id);
      }
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setWalletUser({ id: session.user.id, email: session.user.email });
        fetchWalletAndPackages(session.user.id);
      } else {
        setWalletUser(null);
        setWalletBalance(0);
        setFreeTopsLeft(0);
      }
    });
    return () => authListener.subscription.unsubscribe();
  }, []);

  // Telcell-ով լիցքավորման հայտի ուղարկում
  const handleSubmitTopup = async () => {
    if (!walletUser || topupAmount < 500) return;
    setTopupSubmitting(true);
    const { error } = await supabase.from("topup_requests").insert([
      {
        user_id: walletUser.id,
        user_email: walletUser.email || "",
        amount: topupAmount,
        method: "Telcell Wallet",
        status: "pending",
      },
    ]);
    setTopupSubmitting(false);
    if (error) {
      alert("Սխալ՝ " + error.message);
    } else {
      fetch("/api/notify-topup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userEmail: walletUser.email, amount: topupAmount }) }).catch(() => {}); alert("Հայտն ուղարկված է։ Telcell փոխանցումը ստուգելուց հետո ձեր բալանսը կլիցքավորվի։");
      setIsTopupModalOpen(false);
    }
  };

  // TOP կոճակի սեղմում (նախ ստուգում է freeTopsLeft-ը, եթե 0 է՝ բացում է վճարման պատուհանը)
  const handleTopButtonClick = async (car: Car) => {
    if (!walletUser) return;

    if (freeTopsLeft > 0) {
      setBuyingTop(true);
      const newFreeTops = freeTopsLeft - 1;
      const currentTopUntil = car.top_until ? new Date(car.top_until).getTime() : 0;
const baseTime = currentTopUntil > Date.now() ? currentTopUntil : Date.now();
const topUntilDate = new Date(baseTime + 7 * 24 * 60 * 60 * 1000).toISOString();

      const { error: profileErr } = await supabase
        .from("profiles")
        .update({ free_tops_left: newFreeTops })
        .eq("id", walletUser.id);

      if (profileErr) {
        setBuyingTop(false);
        alert("Սխալ՝ " + profileErr.message);
        return;
      }

      const { error: carErr } = await supabase
        .from("cars")
        .update({ is_top: true, top_until: topUntilDate })
        .eq("id", car.id);

      setBuyingTop(false);
      if (carErr) {
        alert("Սխալ՝ " + carErr.message);
      } else {
        setFreeTopsLeft(newFreeTops);
        setCars((prev) =>
          prev.map((c) => (c.id === car.id ? { ...c, is_top: true, top_until: topUntilDate } : c))
        );
        alert(`🔥 Հայտարարությունը դարձավ TOP (7 օրով)։ Մնացել է ${newFreeTops} TOP։`);
      }
      return;
    }

    setTopModalCar(car);
  };

  // TOP փաթեթի գնում բալանսից
  const handleBuyTopPackage = async (pkg: { id: number; days: number; price: number }) => {
  if (!walletUser || !topModalCar) return;

  if (freeTopsLeft > 0) {
    setBuyingTop(true);
    const newFreeTops = freeTopsLeft - 1;
    const currentTopUntil = topModalCar.top_until ? new Date(topModalCar.top_until).getTime() : 0;
    const baseTime = currentTopUntil > Date.now() ? currentTopUntil : Date.now();
    const topUntilDate = new Date(baseTime + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { error: profileErr } = await supabase
      .from("profiles")
      .update({ free_tops_left: newFreeTops })
      .eq("id", walletUser.id);

    if (profileErr) {
      setBuyingTop(false);
      alert("Սխալ՝ " + profileErr.message);
      return;
    }

    const { error: carErr } = await supabase
      .from("cars")
      .update({ is_top: true, top_until: topUntilDate })
      .eq("id", topModalCar.id);

    setBuyingTop(false);
    if (carErr) {
      alert("Սխալ՝ " + carErr.message);
      return;
    }

    setFreeTopsLeft(newFreeTops);
    setCars((prev) =>
      prev.map((c) => (c.id === topModalCar.id ? { ...c, is_top: true, top_until: topUntilDate } : c))
    );
    setTopModalCar(null);
    alert("Հայտարարությունը դարձավ TOP (7 օրով)։ Մնացել է " + newFreeTops + " TOP։");
    return;
  }

  if (walletBalance < pkg.price) {
    setTopModalCar(null);
    setTopupAmount(pkg.price);
    setIsTopupModalOpen(true);
    return;
  }

  setBuyingTop(true);
  const newBalance = walletBalance - pkg.price;
  const currentTopUntil = topModalCar.top_until ? new Date(topModalCar.top_until).getTime() : 0;
  const baseTime = currentTopUntil > Date.now() ? currentTopUntil : Date.now();
  const topUntilDate = new Date(baseTime + pkg.days * 24 * 60 * 60 * 1000).toISOString();

  const { error: walletErr } = await supabase
    .from("profiles")
    .update({ balance: newBalance, updated_at: new Date().toISOString() })
    .eq("id", walletUser.id);

  if (walletErr) {
    setBuyingTop(false);
    alert("Բալանսի սխալ՝ " + walletErr.message);
    return;
  }

  const { error: carErr } = await supabase
    .from("cars")
    .update({ is_top: true, top_until: topUntilDate })
    .eq("id", topModalCar.id);

  setBuyingTop(false);
  if (carErr) {
    alert("Սխալ՝ " + carErr.message);
  } else {
    setWalletBalance(newBalance);
    setCars((prev) =>
      prev.map((c) => (c.id === topModalCar.id ? { ...c, is_top: true, top_until: topUntilDate } : c))
    );
    setTopModalCar(null);
  }
};
const handleBuyAccountPlan = async (
    planType: "vip" | "dealer",
    days: number,
    price: number
  ) => {
    if (!walletUser) {
      alert("Խնդրում ենք նախ մուտք գործել համակարգ");
      return;
    }
    if (walletBalance < price) {
      setIsServicesModalOpen(false);
      setTopupAmount(price);
      setIsTopupModalOpen(true);
      return;
    }

    setBuyingService(true);
    const newBalance = walletBalance - price;
    const baseTime =
      userAccountType === planType &&
      userVipDealerUntil &&
      new Date(userVipDealerUntil).getTime() > Date.now()
        ? new Date(userVipDealerUntil).getTime()
        : Date.now();
    const untilDate = new Date(baseTime + days * 24 * 60 * 60 * 1000).toISOString();
    const maxAds = planType === "dealer" ? 4444 : 10;

    const { error } = await supabase
      .from("profiles")
      .update({
        balance: newBalance,
        account_type: planType,
        max_ads: maxAds,
        vip_or_dealer_until: untilDate,
        updated_at: new Date().toISOString(),
      })
      .eq("id", walletUser.id);

    setBuyingService(false);

    if (error) {
      alert("Սխալ՝ " + error.message);
      return;
    }

    setWalletBalance(newBalance);
    setUserAccountType(planType);
    setUserVipDealerUntil(untilDate);
    setUserProfiles((prev) => ({
      ...prev,
      [walletUser.id]: {
        ...(prev[walletUser.id] || {}),
        account_type: planType,
      },
    }));
    setIsServicesModalOpen(false);
    alert(
      planType === "vip"
        ? `👑 Շնորհավորում ենք․ Ձեր հաշիվը ստացավ VIP կարգավիճակ (${days} օրով)`
        : `🏢 Շնորհավորում ենք․ Ձեր հաշիվը ստացավ Դիլեր կարգավիճակ (${days} օրով)`
    );
  };
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);

  const [ads, setAds] = useState<AdBanner[]>([]);
  const [adTick, setAdTick] = useState(0);
  const [isAdsModalOpen, setIsAdsModalOpen] = useState(false);
  const [adTitle, setAdTitle] = useState("");
  const [adSubtitle, setAdSubtitle] = useState("");
  const [adPhone, setAdPhone] = useState("+374");
  const [adLink, setAdLink] = useState("");
  const [adPlacement, setAdPlacement] = useState<AdPlacement>("top");
  const [adImageFile, setAdImageFile] = useState<File | null>(null);
  const [adImageFiles, setAdImageFiles] = useState<File[]>([]);
  const [adExistingUrls, setAdExistingUrls] = useState<string[]>([]);
  const [adDurationDays, setAdDurationDays] = useState<string>("30");
  const [editingAdId, setEditingAdId] = useState<number | null>(null);
  const [adSaving, setAdSaving] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [activeThreadKey, setActiveThreadKey] = useState<string | null>(null);
  const [draftThread, setDraftThread] = useState<{
    carId: number;
    carTitle: string;
    carImage: string;
    otherUserId: string;
    otherUserName: string;
  } | null>(null);
  const [newMessageText, setNewMessageText] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const [viewMode, setViewMode] = useState<"all" | "my" | "favorites" | "seller">("all");
  const [dashboardTab, setDashboardTab] = useState<"ads" | "stats" | "services" | "settings">("ads");
  const [adStatusFilter, setAdStatusFilter] = useState<"all" | "active" | "draft" | "moderation">("all");
 const [draftCars, setDraftCars] = useState<any[]>([]);
  const [selectedSeller, setSelectedSeller] = useState<SellerFilter | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [pendingFavoriteCarId, setPendingFavoriteCarId] = useState<number | null>(null);

  const [cardImageIndexes, setCardImageIndexes] = useState<Record<number, number>>({});

  // Որոնման ֆիլտրեր
  const [aiMatchedIds, setAiMatchedIds] = useState<(string | number)[] | null>(null);
const [aiSearching, setAiSearching] = useState(false);
const [aiSuggestion, setAiSuggestion] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMake, setSelectedMake] = useState("ALL_MAKES");
  const [selectedModel, setSelectedModel] = useState("ALL_MODELS");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [priceFrom, setPriceFrom] = useState("");
  const [priceTo, setPriceTo] = useState("");
  const [selectedSteering, setSelectedSteering] = useState("ALL");
  const [selectedCustoms, setSelectedCustoms] = useState("ALL");
  const [onlyElectric, setOnlyElectric] = useState(false);
  const [onlyMoto, setOnlyMoto] = useState(false);
  const [sortBy, setSortBy] = useState("newest");

  const [usaSlideIndex, setUsaSlideIndex] = useState(0);

  const usaPromoSlides = useMemo(
    () => [
      {
        image: "/USA-1.jpg",
        label: t.usaStep1 || "1. ԱՄՆ աճուրդում կայանված մեքենա",
      },
      {
        image: "/USA-2.png",
        label: t.usaStep2 || "2. Տեղափոխում պահեստ / նավահանգիստ",
      },
      {
        image: "/USA-3.jfif",
        label: t.usaStep3 || "3. Կոնտեյներում բարձում",
      },
      {
        image: "/USA-4.jfif",
        label: t.usaStep4 || "4. Նավով ծովային տեղափոխում",
      },
      {
        image: "/USA-5.jpg",
        label: t.usaStep5 || "5. Ժամանում և մաքսազերծում",
      },
      {
        image: "/USA-6.jfif",
        label: t.usaStep6 || "6. Նախապատրաստում և ստուգում",
      },
      {
        image: "/USA-7.jpeg",
        label: t.usaStep7 || "7. Արդեն պատրաստի մեքենան",
      },
      {
        image: "/USA-8.jpg",
        label: t.usaStep8 || "8. Բանալին հանձնում ենք հաճախորդին",
      },
    ],
    [t]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setUsaSlideIndex((prev) => (prev + 1) % 8);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const adTimer = setInterval(() => {
      setAdTick((prev) => prev + 1);
    }, 5000);
    return () => clearInterval(adTimer);
  }, []);

  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  useEffect(() => {
  if (!selectedCar && window.location.pathname.startsWith("/car/")) {
    window.history.pushState(null, "", "/");
  }
}, [selectedCar]);

useEffect(() => {
  const handlePopState = () => {
    if (!window.location.pathname.startsWith("/car/")) {
      setSelectedCar(null);
    }
  };
  window.addEventListener("popstate", handlePopState);
  return () => window.removeEventListener("popstate", handlePopState);
}, []);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | number | null>(null);

  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
  if (!user) {
    setDraftCars([]);
    return;
  }

  const fetchDrafts = async () => {
    const { data, error } = await supabase
      .from("drafts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setDraftCars(data);
    }
  };

  fetchDrafts();
}, [user]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authReasonMessage, setAuthReasonMessage] = useState("");
  const [pendingActionAfterAuth, setPendingActionAfterAuth] = useState<
    "favorites" | "add_car" | null
  >(null);
  const [authName, setAuthName] = useState("");
  const [authLoginIdentifier, setAuthLoginIdentifier] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPhone, setAuthPhone] = useState("+374");
  const [authHasWhatsapp, setAuthHasWhatsapp] = useState(false);
  const [authHasViber, setAuthHasViber] = useState(false);
  const [authAvatarFile, setAuthAvatarFile] = useState<File | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [verificationSentTo, setVerificationSentTo] = useState("");
  const [resendingEmail, setResendingEmail] = useState(false);

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("+374");
  const [profileHasWhatsapp, setProfileHasWhatsapp] = useState(false);
  const [profileHasViber, setProfileHasViber] = useState(false);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState("");
  const [profileAvatarFile, setProfileAvatarFile] = useState<File | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Հայտարարության դաշտեր
 const [vehicleType, setVehicleType] = useState<
  "car" | "motorcycle" | "truck" | "bus" | "damaged" | "parts"
>("car");
  const [make, setMake] = useState("");
  const [showMakeDropdown, setShowMakeDropdown] = useState(false);
  const [model, setModel] = useState("");
  const [showModelDropdown, setShowModelDropdown] = useState(false);

  const [year, setYear] = useState(2020);
  const [price, setPrice] = useState("");
  const [mileage, setMileage] = useState("");
  const [mileageUnit, setMileageUnit] = useState<"կմ" | "մղոն">("կմ");
  const [fuel, setFuel] = useState("Բենզին");
  const [engineVolume, setEngineVolume] = useState("2.0");
  const [color, setColor] = useState("Սև");
  const [interiorColor, setInteriorColor] = useState("Սև");
  const [headlights, setHeadlights] = useState("LED");
  const [wheels, setWheels] = useState("R17");
  const [exchange, setExchange] = useState(false);
  const [transmission, setTransmission] = useState("Ավտոմատ");
  const [bodyType, setBodyType] = useState("Սեդան");
  const [steering, setSteering] = useState("Ձախ");
  const [customsCleared, setCustomsCleared] = useState(true);
  const [location, setLocation] = useState("Երևան");
  const [vin, setVin] = useState("");
  const [description, setDescription] = useState("");
  const [aiGenerating, setAiGenerating] = useState(false);

  const [currency, setCurrency] = useState<"$" | "֏">("$");
  const [gasEquipment, setGasEquipment] = useState("Չկա");
  const [drivetrain, setDrivetrain] = useState("Առջևի");
  const [vinLoading, setVinLoading] = useState(false);
  const [vinStatus, setVinStatus] = useState("");
  const [showColorDropdown, setShowColorDropdown] = useState(false);
  const [showInteriorColorDropdown, setShowInteriorColorDropdown] = useState(false);

  useEffect(() => {
    const clean = vin.trim().toUpperCase();
    if (clean.length !== 17) {
      setVinStatus("");
      return;
    }
    let cancelled = false;
    const decodeVin = async () => {
      setVinLoading(true);
      setVinStatus("Ստուգվում է VIN-ը...");
      try {
        const res = await fetch(
          `https://vpic.nhtsa.dot.gov/api/vehicles/decodevinvaluesextended/${clean}?format=json`
        );
        const json = await res.json();
        const item = json?.Results?.[0];
        if (!cancelled && item && item.Make) {
          const formattedMake =
            item.Make.charAt(0).toUpperCase() + item.Make.slice(1).toLowerCase();
          setMake(
            ["BMW", "GMC", "BYD"].includes(item.Make.toUpperCase())
              ? item.Make.toUpperCase()
              : formattedMake
          );
          if (item.Model) setModel(item.Model);
          if (item.ModelYear) setYear(Number(item.ModelYear));

          if (item.DisplacementL) {
            setEngineVolume(Number(item.DisplacementL).toFixed(1));
          }

          const fuelRaw = (item.FuelTypePrimary || "").toLowerCase();
          const elecRaw = (item.ElectrificationLevel || "").toLowerCase();
          if (elecRaw.includes("bev") || fuelRaw === "electric") {
            setFuel("Էլեկտրական");
          } else if (
            elecRaw.includes("hybrid") ||
            elecRaw.includes("phev") ||
            fuelRaw.includes("hybrid")
          ) {
            setFuel("Հիբրիդ");
          } else if (fuelRaw.includes("diesel")) {
            setFuel("Դիզել");
          } else if (fuelRaw.includes("gas") && !fuelRaw.includes("gasoline")) {
            setFuel("Գազ");
          } else if (fuelRaw.includes("gasoline")) {
            setFuel("Բենզին");
          }

          const transRaw = (item.TransmissionStyle || "").toLowerCase();
          if (transRaw.includes("cvt")) setTransmission("Վարիատոր");
          else if (transRaw.includes("dual") || transRaw.includes("dct")) setTransmission("Ռոբոտ");
          else if (transRaw.includes("manual")) setTransmission("Մեխանիկական");
          else if (transRaw.includes("auto")) setTransmission("Ավտոմատ");

          const bodyRaw = (item.BodyClass || "").toLowerCase();
          if (bodyRaw.includes("sedan")) setBodyType("Սեդան");
          else if (bodyRaw.includes("sport utility") || bodyRaw.includes("suv"))
            setBodyType("Ամենագնաց");
          else if (bodyRaw.includes("crossover")) setBodyType("Քրոսովեր");
          else if (bodyRaw.includes("hatchback")) setBodyType("Հեթչբեք");
          else if (bodyRaw.includes("coupe")) setBodyType("Կուպե");
          else if (bodyRaw.includes("wagon")) setBodyType("Ունիվերսալ");
          else if (bodyRaw.includes("minivan") || bodyRaw.includes("van"))
            setBodyType("Մինիվեն");
          else if (bodyRaw.includes("pickup")) setBodyType("Պիկապ");
          else if (bodyRaw.includes("convertible")) setBodyType("Կաբրիոլետ");

          const driveRaw = (item.DriveType || "").toLowerCase();
          if (
            driveRaw.includes("awd") ||
            driveRaw.includes("4wd") ||
            driveRaw.includes("all-wheel") ||
            driveRaw.includes("4-wheel")
          ) {
            setDrivetrain("Լիաքարշ");
          } else if (driveRaw.includes("rwd") || driveRaw.includes("rear")) {
            setDrivetrain("Հետևի");
          } else if (driveRaw.includes("fwd") || driveRaw.includes("front")) {
            setDrivetrain("Առջևի");
          }

          const steerRaw = (item.SteeringLocation || "").toLowerCase();
          if (steerRaw.includes("right")) setSteering("Աջ");
          else setSteering("Ձախ");

          setVinStatus(`✓ Գտնվեց՝ ${item.ModelYear || ""} ${formattedMake} ${item.Model || ""}`);
        } else if (!cancelled) {
          setVinStatus("VIN-ը ստուգված է (լրացրեք մնացածը ձեռքով)");
        }
      } catch {
        if (!cancelled) setVinStatus("");
      } finally {
        if (!cancelled) setVinLoading(false);
      }
    };
    decodeVin();
    return () => {
      cancelled = true;
    };
  }, [vin]);

  const handleGenerateDescription = async () => {
    if (!make && !model) {
      alert("Խնդրում ենք նախ ընտրել մեքենայի մակնիշն ու մոդելը");
      return;
    }
    setAiGenerating(true);
    try {
      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_description",
          data: {
            brand: make,
            model,
            year,
            mileage: mileage ? `${mileage} ${mileageUnit}` : "",
            engine: engineVolume,
            fuel,
            transmission,
            notes: `${bodyType}, գույնը՝ ${color}, ${customsCleared ? "մաքսազերծված է" : "մաքսազերծված չէ"}, գտնվելու վայրը՝ ${location}${description ? `. Լրացուցիչ՝ ${description}` : ""}`,
          },
        }),
      });
      const data = await res.json();
      if (data.text) {
        setDescription(data.text);
      } else {
        alert(data.error || "Չհաջողվեց գեներացնել նկարագրությունը");
      }
    } catch {
      alert("Կապի սխալ AI-ի հետ");
    } finally {
      setAiGenerating(false);
    }
  };
  const [phone, setPhone] = useState("+374");
  const [hasWhatsapp, setHasWhatsapp] = useState(false);
  const [hasViber, setHasViber] = useState(false);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
const previewPhotos = useMemo(() => {
  const fileUrls = (imageFiles ?? []).map((file) => URL.createObjectURL(file));
  return [...(existingImages ?? []), ...fileUrls];
}, [existingImages, imageFiles]);
useEffect(() => {
  return () => {
    previewPhotos.forEach((url) => {
      if (url.startsWith("blob:")) {
        URL.revokeObjectURL(url);
      }
    });
  };
}, [previewPhotos]);
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

  const handleSelectLanguage = (selected: Language) => {
    setLang(selected);
    setIsLangModalOpen(false);
    try {
      localStorage.setItem("buysellcars_lang", selected);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("buysellcars_lang") as Language | null;
      if (savedLang && (savedLang === "hy" || savedLang === "ru" || savedLang === "en")) {
        setLang(savedLang);
      } else {
        setIsLangModalOpen(true);
      }
    } catch {
      setIsLangModalOpen(true);
    }
  }, []);

  const uploadSingleImage = async (file: File, prefix = "img") => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("car-images")
      .upload(fileName, file);

    if (uploadError) {
      throw new Error("Նկարի վերբեռնման սխալ: " + uploadError.message);
    }

    const { data: publicUrlData } = supabase.storage
      .from("car-images")
      .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
  };

  const checkPhoneAvailable = async (
    rawPhone: string,
    excludeUserId?: string
  ): Promise<boolean> => {
   const clean = rawPhone.replace(/[^\d+]/g, "").trim();
if (clean.replace(/\D/g, "").length < 7) return false;

    if (!excludeUserId) {
  await supabase.rpc("cleanup_unconfirmed_phone", { target_phone: clean });
}

let query = supabase
  .from("profiles")
  .select("id")
  .eq("phone_normalized", clean);

if (excludeUserId) {
  query = query.neq("id", excludeUserId);
}

const { data, error } = await query.maybeSingle();
if (error) {
  console.error("Phone check error:", error.message);
  return true;
}
return !data;
  };
  const [userProfiles, setUserProfiles] = useState<
    Record<string, { account_type: "regular" | "vip" | "dealer"; max_ads: number; free_tops_left?: number }>
  >({});

  const getSellerTier = (userId?: string | null): "regular" | "vip" | "dealer" => {
    if (!userId) return "regular";
    return userProfiles[userId]?.account_type || "regular";
  };

  const getSellerMaxAds = (userId?: string | null): number => {
    if (!userId) return 3;
    return userProfiles[userId]?.max_ads ?? 3;
  };

  const fetchCars = async () => {
    setLoading(true);
    const [carsRes, profilesRes] = await Promise.all([
      supabase.from("cars").select("*").order("id", { ascending: false }),
      supabase.from("profiles").select("id, account_type, max_ads, free_tops_left"),
    ]);

    if (profilesRes.data) {
      const map: Record<
        string,
        { account_type: "regular" | "vip" | "dealer"; max_ads: number; free_tops_left?: number }
      > = {};
      profilesRes.data.forEach((p: any) => {
        map[p.id] = {
          account_type: p.account_type || "regular",
          max_ads: p.max_ads ?? 3,
          free_tops_left: p.free_tops_left ?? 0,
        };
      });
      setUserProfiles(map);

      if (walletUser && map[walletUser.id]) {
        setFreeTopsLeft(map[walletUser.id].free_tops_left ?? 0);
      }
    }

    if (carsRes.error) {
      console.error("Սխալ բեռնելիս:", carsRes.error.message);
    } else if (carsRes.data) {
      setCars(carsRes.data);
    }
    setLoading(false);
  };

  const fetchAds = async () => {
    const { data, error } = await supabase
      .from("ads")
      .select("*")
      .order("id", { ascending: false });

    if (!error && data) {
      setAds(data as AdBanner[]);
    }
  };

  const fetchMessages = async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`)
      .order("created_at", { ascending: true });

    if (!error && data) {
      setMessages(data as ChatMessage[]);
    }
  };

  const loadUserFavorites = async (
    currentUserId: string,
    carIdToAdd?: number | null
  ) => {
    if (carIdToAdd) {
      await supabase
        .from("favorites")
        .upsert(
          [{ user_id: currentUserId, car_id: carIdToAdd }],
          { onConflict: "user_id,car_id" }
        );
    }

    const { data, error } = await supabase
      .from("favorites")
      .select("car_id")
      .eq("user_id", currentUserId);

    if (error) {
      console.error("Favorites fetch error:", error.message);
      return;
    }

    const dbIds = (data || []).map((row) => Number(row.car_id));
    setFavoriteIds(dbIds);
  };

  useEffect(() => {
    fetchCars();
    fetchAds();
    try {
      localStorage.removeItem("buysellcars_favorites");
    } catch {
      // ignore
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.user_metadata?.phone) {
        setPhone(formatArmenianPhoneInput(currentUser.user_metadata.phone));
      }
      setHasWhatsapp(Boolean(currentUser?.user_metadata?.has_whatsapp));
      setHasViber(Boolean(currentUser?.user_metadata?.has_viber));
      if (currentUser) {
        fetchMessages(currentUser.id);
        loadUserFavorites(currentUser.id);
      } else {
        setFavoriteIds([]);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.user_metadata?.phone) {
        setPhone(formatArmenianPhoneInput(currentUser.user_metadata.phone));
      }
      setHasWhatsapp(Boolean(currentUser?.user_metadata?.has_whatsapp));
      setHasViber(Boolean(currentUser?.user_metadata?.has_viber));
      if (currentUser) {
        fetchMessages(currentUser.id);
        loadUserFavorites(currentUser.id);
      } else {
        setMessages([]);
        setFavoriteIds([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchMessages(user.id);
    }, 8000);
    return () => clearInterval(interval);
  }, [user]);
  useEffect(() => {
    if (!selectedCar) return;
    const imagesList = getCarImages(selectedCar);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isLightboxOpen) {
          setIsLightboxOpen(false);
          setIsZoomed(false);
        } else {
          setSelectedCar(null);
        }
      } else if (e.key === "ArrowLeft" && imagesList.length > 1) {
        e.preventDefault();
        setIsZoomed(false);
        setActiveImageIndex((prev) =>
          prev === 0 ? imagesList.length - 1 : prev - 1
        );
      } else if (e.key === "ArrowRight" && imagesList.length > 1) {
        e.preventDefault();
        setIsZoomed(false);
        setActiveImageIndex((prev) =>
          prev === imagesList.length - 1 ? 0 : prev + 1
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCar, isLightboxOpen]);

  const conversationThreads = useMemo<ConversationThread[]>(() => {
    if (!user) return [];
    const map = new Map<string, ConversationThread>();

    for (const msg of messages) {
      const otherUserId =
        msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
      const otherUserName =
        msg.sender_id === user.id
          ? msg.receiver_name || "Օգտատեր"
          : msg.sender_name || "Օգտատեր";
      const key = `${msg.car_id}_${otherUserId}`;
      const carObj = cars.find((c) => c.id === msg.car_id);
      const carTitle = carObj
        ? `${carObj.make} ${carObj.model} (${carObj.year})`
        : `#${msg.car_id}`;
      const carImage = carObj ? getCarImages(carObj)[0] : DEFAULT_CAR_IMAGE;

      const existing = map.get(key);
      const isUnread = msg.receiver_id === user.id && !msg.is_read;

      if (!existing) {
        map.set(key, {
          key,
          carId: msg.car_id,
          carTitle,
          carImage,
          otherUserId,
          otherUserName,
          lastMessage: msg.content,
          lastTime: msg.created_at,
          unreadCount: isUnread ? 1 : 0,
        });
      } else {
        existing.lastMessage = msg.content;
        existing.lastTime = msg.created_at;
        if (isUnread) existing.unreadCount += 1;
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime()
    );
  }, [messages, user, cars]);

  const totalUnreadMessages = useMemo(
    () => conversationThreads.reduce((sum, t) => sum + t.unreadCount, 0),
    [conversationThreads]
  );

  const activeThreadMessages = useMemo(() => {
    if (!user || !activeThreadKey) return [];
    return messages.filter((msg) => {
      const otherUserId =
        msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
      return `${msg.car_id}_${otherUserId}` === activeThreadKey;
    });
  }, [messages, user, activeThreadKey]);

  const markThreadAsRead = async (threadKey: string) => {
    if (!user) return;
    const unreadIds = messages
      .filter((m) => {
        const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        return (
          `${m.car_id}_${otherId}` === threadKey &&
          m.receiver_id === user.id &&
          !m.is_read
        );
      })
      .map((m) => m.id);

    if (unreadIds.length === 0) return;

    await supabase
      .from("messages")
      .update({ is_read: true })
      .in("id", unreadIds);

    setMessages((prev) =>
      prev.map((m) => (unreadIds.includes(m.id) ? { ...m, is_read: true } : m))
    );
  };

  const handleOpenChatWithSeller = (car: Car) => {
    if (!user) {
      setSelectedCar(null);
      setAuthMode("login");
      setAuthReasonMessage("Վաճառողին գրելու համար մուտք գործեք կամ գրանցվեք։");
      setPendingActionAfterAuth(null);
      setPendingFavoriteCarId(null);
      setAuthError("");
      setVerificationSentTo("");
      setIsAuthModalOpen(true);
      return;
    }

    if (!car.user_id) {
      alert("Այս հայտարարության վաճառողը գրանցված չէ կայքում․ կարող եք զանգահարել։");
      return;
    }

    if (car.user_id === user.id) {
      setSelectedCar(null);
      setIsChatModalOpen(true);
      return;
    }
const threadKey = `${car.id}_${car.user_id}`;
    setSelectedCar(null);
    setActiveThreadKey(threadKey);
    setDraftThread({
      carId: car.id,
      carTitle: `${car.make} ${car.model} (${car.year})`,
      carImage: getCarImages(car)[0],
      otherUserId: car.user_id,
      otherUserName: getSellerDisplayName(car),
    });
    setIsChatModalOpen(true);
    markThreadAsRead(threadKey);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newMessageText.trim()) return;

    const currentThread =
      conversationThreads.find((t) => t.key === activeThreadKey) || draftThread;
    if (!currentThread) return;

    setSendingMessage(true);
    try {
      const senderName =
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Օգտատեր";

      const { error } = await supabase.from("messages").insert([
        {
          car_id: currentThread.carId,
          sender_id: user.id,
          sender_name: senderName,
          receiver_id: currentThread.otherUserId,
          receiver_name: currentThread.otherUserName,
          content: newMessageText.trim(),
          is_read: false,
        },
      ]);

      if (error) throw error;

      setNewMessageText("");
      await fetchMessages(user.id);
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Սխալ հաղորդագրությունն ուղարկելիս";
      alert(msg);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!adTitle.trim()) return;

    const cleanAdPhone = adPhone === "+374" ? "" : adPhone.trim();
    if (cleanAdPhone && !isValidArmenianPhone(cleanAdPhone)) {
      alert("Գովազդատուի հեռախոսահամարը պետք է լինի +374XXXXXXXX ձևաչափով (օր.՝ +374 XX XXXXXX)");
      return;
    }

    setAdSaving(true);
    try {
      const finalUrls: string[] = [...adExistingUrls];
      const filesToUpload = adImageFiles.length > 0 ? adImageFiles : (adImageFile ? [adImageFile] : []);
      for (const f of filesToUpload) {
        const u = await uploadSingleImage(f, "ad");
        if (u) finalUrls.push(u);
      }
      const daysNum = parseInt(adDurationDays, 10);
      const expiresAt = !isNaN(daysNum) && daysNum > 0
        ? new Date(Date.now() + daysNum * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const payload = {
        title: adTitle.trim(),
        subtitle: adSubtitle.trim(),
        phone: cleanAdPhone,
        link_url: adLink.trim(),
        placement: adPlacement,
        image_url: finalUrls[0] || "",
        image_urls: finalUrls,
        expires_at: expiresAt,
        is_active: true,
      };

      if (editingAdId) {
        const { error } = await supabase.from("ads").update(payload).eq("id", editingAdId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("ads").insert([payload]);
        if (error) throw error;
      }

      resetAdForm();
      await fetchAds();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving ad";
      alert(msg);
    } finally {
      setAdSaving(false);
    }
  };

    const getAdImages = (ad: AdBanner): string[] => {
    if (Array.isArray(ad.image_urls) && ad.image_urls.length > 0) return ad.image_urls;
    return ad.image_url ? [ad.image_url] : [];
  };
  const isAdExpired = (ad: AdBanner): boolean => {
    if (!ad.expires_at) return false;
    return new Date(ad.expires_at).getTime() <= Date.now();
  };
  const handleStartEditAd = (ad: AdBanner) => {
    setEditingAdId(ad.id);
    setAdTitle(ad.title || "");
    setAdSubtitle(ad.subtitle || "");
    setAdPhone(ad.phone || "+374");
    setAdLink(ad.link_url || "");
    setAdPlacement(ad.placement);
    setAdExistingUrls(getAdImages(ad));
    setAdImageFiles([]);
    setAdImageFile(null);
    if (ad.expires_at) {
      const rem = Math.max(1, Math.ceil((new Date(ad.expires_at).getTime() - Date.now()) / 86400000));
      setAdDurationDays(String(rem));
    } else {
      setAdDurationDays("");
    }
  };
  const resetAdForm = () => {
    setEditingAdId(null);
    setAdTitle("");
    setAdSubtitle("");
    setAdPhone("+374");
    setAdLink("");
    setAdExistingUrls([]);
    setAdImageFiles([]);
    setAdImageFile(null);
    setAdDurationDays("30");
  };

  const handleToggleAdStatus = async (ad: AdBanner) => {
    const { error } = await supabase
      .from("ads")
      .update({ is_active: !ad.is_active })
      .eq("id", ad.id);
    if (!error) {
      await fetchAds();
    }
  };

  const handleDeleteAd = async (adId: number) => {
    if (!confirm("Ջնջե՞լ այս գովազդը։")) return;
    const { error } = await supabase.from("ads").delete().eq("id", adId);
    if (!error) {
      await fetchAds();
    }
  };

  const topAdsList = useMemo(
    () => ads.filter((a) => a.is_active && !isAdExpired(a) && a.placement === "top"),
    [ads]
  );

  const feedAdsList = useMemo(
    () => ads.filter((a) => a.is_active && !isAdExpired(a) && a.placement === "feed"),
    [ads]
  );

  const activeLeftAd1 = useMemo(() => {
    const list = ads.filter(
      (a) => a.is_active && !isAdExpired(a) && (a.placement === "left_1" || a.placement === "left")
    );
    return list.length > 0 ? list[adTick % list.length] : undefined;
  }, [ads, adTick]);

  const activeLeftAd2 = useMemo(() => {
    const list = ads.filter(
      (a) => a.is_active && !isAdExpired(a) && a.placement === "left_2"
    );
    return list.length > 0 ? list[adTick % list.length] : undefined;
  }, [ads, adTick]);

  const activeRightAd1 = useMemo(() => {
    const list = ads.filter(
      (a) => a.is_active && !isAdExpired(a) && (a.placement === "right_1" || a.placement === "right")
    );
    return list.length > 0 ? list[adTick % list.length] : undefined;
  }, [ads, adTick]);

  const activeRightAd2 = useMemo(() => {
    const list = ads.filter(
      (a) => a.is_active && !isAdExpired(a) && a.placement === "right_2"
    );
    return list.length > 0 ? list[adTick % list.length] : undefined;
  }, [ads, adTick]);

  const mobileSideAdsList = useMemo(
    () =>
      [activeLeftAd1, activeLeftAd2, activeRightAd1, activeRightAd2].filter(
        (a): a is AdBanner => Boolean(a)
      ),
    [activeLeftAd1, activeLeftAd2, activeRightAd1, activeRightAd2]
  );

  const handleCardSlide = (
    e: React.MouseEvent,
    carId: number,
    totalImages: number,
    direction: "prev" | "next"
  ) => {
    e.stopPropagation();
    setCardImageIndexes((prev) => {
      const current = prev[carId] || 0;
      const nextIdx =
        direction === "prev"
          ? current === 0
            ? totalImages - 1
            : current - 1
          : current === totalImages - 1
          ? 0
          : current + 1;
      return { ...prev, [carId]: nextIdx };
    });
  };

  const toggleFavorite = async (e: React.MouseEvent, carId: number) => {
    e.stopPropagation();

    if (!user) {
      setSelectedCar(null);
      setAuthMode("login");
      setAuthReasonMessage(
        "Նախընտրելու համար խնդրում ենք մուտք գործել կամ գրանցվել։"
      );
      setPendingFavoriteCarId(carId);
      setPendingActionAfterAuth(null);
      setAuthError("");
      setVerificationSentTo("");
      setAuthPhone("+374");
      setIsAuthModalOpen(true);
      return;
    }

    const isCurrentlyFav = favoriteIds.includes(carId);
    const updated = isCurrentlyFav
      ? favoriteIds.filter((id) => id !== carId)
      : [...favoriteIds, carId];

    setFavoriteIds(updated);

    if (isCurrentlyFav) {
      await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("car_id", carId);
    } else {
      await supabase
        .from("favorites")
        .upsert(
          [{ user_id: user.id, car_id: carId }],
          { onConflict: "user_id,car_id" }
        );
    }
  };

  const handleOpenFavoritesTab = () => {
    if (!user) {
      setSelectedCar(null);
      setAuthMode("login");
      setAuthReasonMessage(
        "Նախընտրելու և ընտրյալները դիտելու համար խնդրում ենք մուտք գործել կամ գրանցվել։"
      );
      setPendingActionAfterAuth("favorites");
      setPendingFavoriteCarId(null);
      setAuthError("");
      setVerificationSentTo("");
      setAuthPhone("+374");
      setIsAuthModalOpen(true);
      return;
    }

    setSelectedSeller(null);
    setViewMode(viewMode === "favorites" ? "all" : "favorites");
  };

  const getSellerCarsCount = (car: Car) => {
    return cars.filter((c) =>
      isSameSeller(c, { userId: car.user_id, phone: car.phone })
    ).length;
  };

  const handleOpenSellerPage = (e: React.MouseEvent, car: Car) => {
    e.stopPropagation();
    setSelectedSeller({
      userId: car.user_id,
      phone: car.phone,
      location: car.location,
      name: getSellerDisplayName(car),
      avatar: car.seller_avatar || "",
    });
    setSelectedCar(null);
    setIsLightboxOpen(false);
    setViewMode("seller");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenProfileSettings = () => {
    if (!user) return;
    setProfileName(user.user_metadata?.full_name || "");
    setProfilePhone(user.user_metadata?.phone || "");
    setProfileHasWhatsapp(Boolean(user.user_metadata?.has_whatsapp));
    setProfileHasViber(Boolean(user.user_metadata?.has_viber));
    setProfileAvatarUrl(user.user_metadata?.avatar_url || "");
    setProfileAvatarFile(null);
    setProfileError("");
    setIsProfileModalOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileError("");

    if (!profileName.trim()) {
      setProfileError("Խնդրում ենք մուտքագրել ձեր անունը");
      return;
    }

   const formattedPhone = profilePhone.replace(/[^\d+]/g, "").trim();
if (formattedPhone.replace(/\D/g, "").length < 7) {
  setProfileError(
    "Խնդրում ենք մուտքագրել ճիշտ հեռախոսահամար (օր.՝ +374 XX XXXXXX կամ +79991234567)"
  );
  return;
}

    setProfileSaving(true);
    try {
      const isAvailable = await checkPhoneAvailable(formattedPhone, user.id);
      if (!isAvailable) {
        throw new Error("Այս հեռախոսահամարով արդեն գրանցված այլ հաշիվ կա։");
      }

      let finalAvatar = profileAvatarUrl;
      if (profileAvatarFile) {
        finalAvatar = await uploadSingleImage(profileAvatarFile, "avatar");
      }

      const { data: updatedAuth, error: authUpdateErr } =
        await supabase.auth.updateUser({
          data: {
            full_name: profileName.trim(),
            phone: formattedPhone,
            has_whatsapp: profileHasWhatsapp,
            has_viber: profileHasViber,
            avatar_url: finalAvatar,
          },
        });

      if (authUpdateErr) {
        if (
          authUpdateErr.message.includes("հեռախոսահամար") ||
          authUpdateErr.message.includes("unique")
        ) {
          throw new Error("Այս հեռախոսահամարով արդեն գրանցված այլ հաշիվ կա։");
        }
        throw authUpdateErr;
      }

      if (updatedAuth.user) {
        setUser(updatedAuth.user);
      }

      setPhone(formattedPhone);
      setHasWhatsapp(profileHasWhatsapp);
      setHasViber(profileHasViber);

      await supabase
        .from("cars")
        .update({
          seller_name: profileName.trim(),
          seller_avatar: finalAvatar,
          phone: formattedPhone,
          has_whatsapp: profileHasWhatsapp,
          has_viber: profileHasViber,
        })
        .eq("user_id", user.id);

      setIsProfileModalOpen(false);
      await fetchCars();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Սխալ պրոֆիլը պահպանելիս";
      setProfileError(msg);
    } finally {
      setProfileSaving(false);
    }
  };
const handleSaveDraft = async () => {
  if (!user) return;
  setSubmitting(true);

  try {
    const uploadedUrls: string[] = [];
    if (imageFiles.length > 0) {
     for (const file of imageFiles) {
  const watermarkedFile = await addWatermarkToImage(file, "BuySellCars.am");
  const url = await uploadSingleImage(watermarkedFile, "car");
  uploadedUrls.push(url);
}
    }

    const draftImages = [...existingImages, ...uploadedUrls].filter(
      (url) => url !== DEFAULT_CAR_IMAGE
    );

    const draftPayload = {
      user_id: user.id,
      vehicle_type: vehicleType,
      make: make || "Անանուն մեքենա",
      model: model || "",
      year: year ? String(year) : "",
      price: price || "",
      currency,
      mileage: mileage || "",
      mileage_unit: mileageUnit,
      fuel,
      engine_volume: engineVolume,
      color,
      interior_color: interiorColor,
      headlights,
      wheels,
      exchange,
      transmission,
      body_type: bodyType,
      steering,
      gas_equipment: gasEquipment,
      drivetrain,
      customs_cleared: customsCleared,
      location,
      vin,
      description: description || "",
      images: draftImages,
      features: features,
    };

    const { data, error } = activeDraftId
      ? await supabase
          .from("drafts")
          .update(draftPayload)
          .eq("id", activeDraftId)
          .select()
          .single()
      : await supabase
          .from("drafts")
          .insert(draftPayload)
          .select()
          .single();

    if (error) {
      console.error("Error saving draft:", error);
      alert("Սխալ սևագիրը պահպանելիս․ " + error.message);
      return;
    }

    setActiveDraftId(data.id);
    setDraftCars((prev) =>
      activeDraftId
        ? prev.map((d) => (d.id === data.id ? data : d))
        : [data, ...prev]
    );

    setIsFormModalOpen(false);
    setViewMode("my");
    setDashboardTab("ads");
    setAdStatusFilter("draft");
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Չհաջողվեց պահպանել սևագիրը";
    alert(msg);
  } finally {
    setSubmitting(false);
  }
};
 const resetFormFields = () => {
    setEditingCar(null);
    setVehicleType("car");
    setMake("");
    setModel("");
    setYear(new Date().getFullYear());
    setPrice("");
    setMileage("");
    setMileageUnit("կմ");
    setFuel("");
    setEngineVolume("");
    setColor("");
    setInteriorColor("");
    setHeadlights("");
    setWheels("");
    setExchange(false);
    setTransmission("");
    setBodyType("");
    setSteering("Ձախ");
    setCustomsCleared(true);
    setLocation("");
    setVin("");
    setCurrency("$");
    setGasEquipment("Չկա");
    setDrivetrain("Առջևի");
    setVinStatus("");
    setDescription("");
    setExistingImages([]);
    setImageFiles([]);
    setPhone(user?.user_metadata?.phone || "");
    setHasWhatsapp(Boolean(user?.user_metadata?.has_whatsapp));
    setHasViber(Boolean(user?.user_metadata?.has_viber));
  };
const handleOpenAddModal = () => {
    if (!user) {
      setAuthMode("register");
      setAuthReasonMessage(
        "Հայտարարություն տեղադրելու համար մուտք գործեք կամ գրանցվեք։"
      );
      setPendingActionAfterAuth("add_car");
      setPendingFavoriteCarId(null);
      setAuthError("");
      setVerificationSentTo("");
      setAuthPhone("");
      setIsAuthModalOpen(true);
    } else if (!user.email_confirmed_at) {
      setVerificationSentTo(user.email || "");
      setAuthError("");
      setIsAuthModalOpen(true);
    } else {
      resetFormFields();
      setIsFormModalOpen(true);
    }
  };

  const handleOpenEditModal = (car: Car) => {
    setEditingCar(car);
    setVehicleType(car.vehicle_type === "motorcycle" ? "motorcycle" : "car");
    setMake(car.make);
    setModel(car.model);
    setYear(car.year);
    setPrice(String(car.price));
    setMileage(car.mileage ? String(car.mileage) : "");
    setMileageUnit(car.mileage_unit === "մղոն" ? "մղոն" : "կմ");
    setFuel(car.fuel || "Բենզին");
    setEngineVolume(car.engine_volume || "2.0");
    setColor(car.color || "Սև");
    setInteriorColor(car.interior_color || "Սև");
    setHeadlights(car.headlights || "LED");
    setWheels(car.wheels || "R17");
    setExchange(Boolean(car.exchange));
    setTransmission(car.transmission || "Ավտոմատ");
    setBodyType(
      car.body_type ||
        (car.vehicle_type === "motorcycle" ? "Սպորտբայկ" : "Սեդան")
    );
    setSteering(car.steering || "Ձախ");
    setCurrency(car.currency === "֏" ? "֏" : "$");
    setGasEquipment(car.gas_equipment || "Չկա");
    setDrivetrain(car.drivetrain || "Առջևի");
    setCustomsCleared(car.customs_cleared !== false);
    setLocation(car.location || "Երևան");
    setVin(car.vin || "");
    setDescription(car.description || "");
   setPhone(user?.user_metadata?.phone || car.phone || "");
    setHasWhatsapp(Boolean(car.has_whatsapp));
    setHasViber(Boolean(car.has_viber));
    setExistingImages(getCarImages(car));
    setImageFiles([]);
    // Լրացուցիչ հարմարությունների (features) վերականգնում
    const rawFeatures = (car as any).features ?? [];
    const parsedFeatures = Array.isArray(rawFeatures)
      ? rawFeatures
      : typeof rawFeatures === "string"
        ? (() => {
            try {
              const parsed = JSON.parse(rawFeatures);
              return Array.isArray(parsed)
                ? parsed
                : rawFeatures.split(",").map((s) => s.trim()).filter(Boolean);
            } catch {
              return rawFeatures.split(",").map((s) => s.trim()).filter(Boolean);
            }
          })()
        : [];
    setFeatures(parsedFeatures);
    setIsFormModalOpen(true);
  };

  const handleMakeExistingImageMain = (idx: number) => {
    if (idx === 0) return;
    setExistingImages((prev) => {
      const copy = [...prev];
      const [chosen] = copy.splice(idx, 1);
      copy.unshift(chosen);
      return copy;
    });
  };

  const handleRemoveExistingImage = (idx: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMakeNewImageMain = (idx: number) => {
    if (idx === 0 && existingImages.length === 0) return;
    setImageFiles((prev) => {
      const copy = [...prev];
      const [chosen] = copy.splice(idx, 1);
      copy.unshift(chosen);
      return copy;
    });
  };

  const handleRemoveNewImage = (idx: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleOpenCarDetails = async (car: Car) => {
  setSelectedCar(car);
  window.history.pushState(null, "", "/car/" + car.id);
  setActiveImageIndex(cardImageIndexes[car.id] || 0);
  setIsLightboxOpen(false);
  setIsZoomed(false);

  setCars((prev) =>
    prev.map((item) =>
      item.id === car.id
        ? { ...item, clicks_count: (item.clicks_count ?? 0) + 1 }
        : item
    )
  );
  setSelectedCar((prev) =>
    prev && prev.id === car.id
      ? { ...prev, clicks_count: (prev.clicks_count ?? 0) + 1 }
      : prev
  );

  await supabase.rpc("increment_listing_clicks", { listing_id: car.id });
};

  const handleLightboxImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    e.stopPropagation();
    if (isZoomed) {
      setIsZoomed(false);
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setZoomOrigin({ x, y });
      setIsZoomed(true);
    }
  };

  const handleLightboxMouseMove = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!isZoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        if (!authName.trim()) {
          throw new Error("Խնդրում ենք մուտքագրել ձեր անունը");
        }
     const formattedPhone = authPhone.replace(/[^\d+]/g, "").trim();
if (formattedPhone.replace(/\D/g, "").length < 7) {
  throw new Error(
    "Խնդրում ենք մուտքագրել ճիշտ հեռախոսահամար (օր.՝ +374 XX XXXXXX կամ +79991234567)"
  );
}

        const isAvailable = await checkPhoneAvailable(formattedPhone);
        if (!isAvailable) {
          throw new Error(
            "Այս հեռախոսահամարով արդեն գրանցված հաշիվ կա։ Խնդրում ենք մուտք գործել ձեր հաշիվ։"
          );
        }

        let uploadedAvatarUrl = "";
        if (authAvatarFile) {
          uploadedAvatarUrl = await uploadSingleImage(authAvatarFile, "avatar");
        }

        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            emailRedirectTo:
              typeof window !== "undefined" ? window.location.origin : undefined,
            data: {
              full_name: authName.trim(),
              phone: formattedPhone,
              has_whatsapp: authHasWhatsapp,
              has_viber: authHasViber,
              avatar_url: uploadedAvatarUrl,
            },
          },
        });

        if (error) {
          if (error.message.toLowerCase().includes("already registered")) {
            throw new Error(
              "Այս էլ. փոստով արդեն գրանցված հաշիվ կա։ Սեղմեք «Մուտք գործել»։"
            );
          }
          if (
            error.message.includes("հեռախոսահամար") ||
            error.message.includes("Database error")
          ) {
            throw new Error(
              "Այս հեռախոսահամարով արդեն գրանցված հաշիվ կա։"
            );
          }
          throw error;
        }

        if (data.user && !data.session) {
          setVerificationSentTo(authEmail.trim());
          return;
        }

        if (data.user && data.session) {
          setPhone(formattedPhone);
          setHasWhatsapp(authHasWhatsapp);
          setHasViber(authHasViber);
          setIsAuthModalOpen(false);
          setAuthReasonMessage("");

          await loadUserFavorites(data.user.id, pendingFavoriteCarId);
          setPendingFavoriteCarId(null);

          if (pendingActionAfterAuth === "favorites") {
            setSelectedSeller(null);
            setViewMode("favorites");
          } else if (pendingActionAfterAuth === "add_car") {
            resetFormFields();
            setPhone(formattedPhone);
            setHasWhatsapp(authHasWhatsapp);
            setHasViber(authHasViber);
            setIsFormModalOpen(true);
          }
          setPendingActionAfterAuth(null);
        }
      } else {
        const rawInput = authLoginIdentifier.trim();
        if (!rawInput) {
          throw new Error("Մուտքագրեք ձեր էլ. փոստը կամ հեռախոսահամարը");
        }

        let emailToUse = rawInput;

        if (!rawInput.includes("@")) {
          const formattedLoginPhone = formatArmenianPhoneInput(rawInput);
          if (!isValidArmenianPhone(formattedLoginPhone)) {
            throw new Error(
              "Մուտքագրեք ճիշտ էլ. փոստ կամ հեռախոսահամար (+374XXXXXXXX ձևաչափով)"
            );
          }
          const { data: foundEmail, error: rpcError } = await supabase.rpc(
            "get_email_by_phone",
            { p_phone: formattedLoginPhone }
          );

          if (rpcError || !foundEmail) {
            throw new Error(
              "Այս հեռախոսահամարով գրանցված հաշիվ չգտնվեց"
            );
          }

          emailToUse = foundEmail as string;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailToUse,
          password: authPassword,
        });
        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            setVerificationSentTo(emailToUse);
            return;
          }
          if (error.message.toLowerCase().includes("invalid login")) {
            throw new Error("Սխալ էլ. փոստ / հեռախոսահամար կամ գաղտնաբառ");
          }
          throw error;
        }

        if (data.user?.user_metadata?.phone) {
          setPhone(formatArmenianPhoneInput(data.user.user_metadata.phone));
        }
        setHasWhatsapp(Boolean(data.user?.user_metadata?.has_whatsapp));
        setHasViber(Boolean(data.user?.user_metadata?.has_viber));
        setIsAuthModalOpen(false);
        setAuthReasonMessage("");

        if (data.user) {
          await loadUserFavorites(data.user.id, pendingFavoriteCarId);
          setPendingFavoriteCarId(null);
        }

        if (pendingActionAfterAuth === "favorites") {
          setSelectedSeller(null);
          setViewMode("favorites");
        } else if (pendingActionAfterAuth === "add_car") {
          resetFormFields();
          setIsFormModalOpen(true);
        }
        setPendingActionAfterAuth(null);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Սխալ տեղի ունեցավ մուտք գործելիս";
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!verificationSentTo) return;
    setResendingEmail(true);
    setAuthError("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: verificationSentTo,
      });
      if (error) throw error;
      alert("Հաստատման նամակը կրկին ուղարկվեց ձեր էլ. փոստին։");
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Չհաջողվեց կրկին ուղարկել նամակը";
      setAuthError(msg);
    } finally {
      setResendingEmail(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setPhone("+374");
    setHasWhatsapp(false);
    setHasViber(false);
    setMessages([]);
    setFavoriteIds([]);
    if (viewMode === "my" || viewMode === "favorites") {
      setViewMode("all");
    }
  };

  const handleDeleteCar = async (carId: number) => {
    if (!confirm("Վստա՞հ եք, որ ուզում եք ջնջել այս հայտարարությունը։")) return;

    const { error } = await supabase.from("cars").delete().eq("id", carId);
    if (error) {
      alert("Ջնջելու սխալ: " + error.message);
    } else {
      setCars((prev) => prev.filter((c) => c.id !== carId));
      if (selectedCar?.id === carId) setSelectedCar(null);
    }
  };

  const handlePromoteTop = (carId: number, _currentTop?: boolean) => {
    const foundCar = cars.find((c) => c.id === carId) || null;
    if (!foundCar) return;
    handleTopButtonClick(foundCar);
  };

  // Մակնիշների ցանկ՝ կախված Ավտոմեքենա թե Մոտոցիկլ է ընտրված
 const activeDictionary =
    vehicleType === "motorcycle"
      ? MOTO_MODELS_BY_MAKE
      : vehicleType === "truck"
      ? TRUCK_MODELS_BY_MAKE
      : vehicleType === "bus"
      ? BUS_MODELS_BY_MAKE
      : CAR_MODELS_BY_MAKE;

  const formMakesList = useMemo(() => {
    return Object.keys(activeDictionary).sort((a, b) => a.localeCompare(b));
  }, [activeDictionary]);

  const filteredMakeSuggestions = useMemo(() => {
    const query = make.trim().toLowerCase();
    if (!query) return formMakesList;
    return formMakesList.filter((m) => m.toLowerCase().includes(query));
  }, [make, formMakesList]);

  const validModelsForCurrentMake = useMemo(() => {
    const matchedMakeKey = formMakesList.find(
      (m) => m.toLowerCase() === make.trim().toLowerCase()
    );
    if (!matchedMakeKey) return [];
    return [...activeDictionary[matchedMakeKey]].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [make, formMakesList, activeDictionary]);

  const filteredModelSuggestions = useMemo(() => {
    const query = model.trim().toLowerCase();
    if (!query) return validModelsForCurrentMake;
    return validModelsForCurrentMake.filter((mod) =>
      mod.toLowerCase().includes(query)
    );
  }, [model, validModelsForCurrentMake]);

  // Որոնման ֆիլտրի մակնիշները (ներառում է նաև բազայում օգտատերերի կողմից ձեռքով գրված մակնիշները)
  const searchFilterMakes = useMemo(() => {
    const set = new Set<string>(
      onlyMoto
        ? Object.keys(MOTO_MODELS_BY_MAKE)
        : [
            ...Object.keys(CAR_MODELS_BY_MAKE),
            ...Object.keys(MOTO_MODELS_BY_MAKE),
          ]
    );
    cars.forEach((c) => {
      if (onlyMoto && c.vehicle_type !== "motorcycle") return;
      if (c.make?.trim()) set.add(c.make.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [cars, onlyMoto]);

  const availableModels = useMemo(() => {
    if (selectedMake === "ALL_MAKES") {
      return [];
    }
    const set = new Set<string>();
    const carKey = Object.keys(CAR_MODELS_BY_MAKE).find(
      (k) => k.toLowerCase() === selectedMake.toLowerCase()
    );
    if (carKey) {
      CAR_MODELS_BY_MAKE[carKey].forEach((m) => set.add(m));
    }
    const motoKey = Object.keys(MOTO_MODELS_BY_MAKE).find(
      (k) => k.toLowerCase() === selectedMake.toLowerCase()
    );
    if (motoKey) {
      MOTO_MODELS_BY_MAKE[motoKey].forEach((m) => set.add(m));
    }
    cars.forEach((c) => {
      if (
        c.make.trim().toLowerCase() === selectedMake.toLowerCase() &&
        c.model?.trim()
      ) {
        set.add(c.model.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [selectedMake, cars]);

  const yearsList = useMemo(() => {
    const arr: number[] = [];
    for (let y = 2026; y >= 1980; y--) {
      arr.push(y);
    }
    return arr;
  }, []);

  const handleMakeChange = (newMake: string) => {
    setSelectedMake(newMake);
    setSelectedModel("ALL_MODELS");
  };

const resetFilters = () => {
  setSearchQuery(""); setAiMatchedIds(null); setAiSuggestion("");
  setSelectedMake("ALL_MAKES");
  setSelectedModel("ALL_MODELS");
  setSelectedListingType("ALL");
  setYearFrom("");
  setYearTo("");
  setPriceFrom("");
  setPriceTo("");
  setSelectedSteering("ALL");
  setSelectedCustoms("ALL");
  setOnlyElectric(false);
  setOnlyMoto(false);
  setSortBy("newest");
};

  const filteredCars = useMemo(() => {
  const q = searchQuery.trim().toLowerCase();
  const qOem = normalizeOemCode(searchQuery);

  const result = cars.filter((car) => {
    if (viewMode === "my" && user) {
      if (car.user_id !== user.id) return false;
      if (dashboardTab === "ads") {
        if (adStatusFilter === "draft") {
          return false; // Սևագրեր տաբում ակտիվ մեքենաներ չցուցադրել
        }
        if (adStatusFilter === "moderation") {
          return car.status === "moderation" || car.status === "pending";
        }
        if (adStatusFilter === "active" || adStatusFilter === "all") {
          return car.status !== "moderation" && car.status !== "pending";
        }
      }
    } else if (car.status === "moderation" || car.status === "pending") {
      return false;
    }

    if (viewMode === "favorites") {
      if (!user || !favoriteIds.includes(car.id)) return false;
    }

    if (viewMode === "seller" && selectedSeller) {
      if (!isSameSeller(car, selectedSeller)) return false;
    }

    if (
      aiMatchedIds !== null &&
      !aiMatchedIds.map(String).includes(String(car.id))
    ) {
      return false;
    }

    const matchesSearch =
      aiMatchedIds !== null ||
      !q ||
      car.make.toLowerCase().includes(q) ||
      car.model.toLowerCase().includes(q) ||
      (car.color && car.color.toLowerCase().includes(q)) ||
      (car.vin && car.vin.toLowerCase().includes(q)) ||
      (car.oem_code && car.oem_code.toLowerCase().includes(q)) ||
      (qOem &&
        normalizeOemCode(car.oem_code_norm || car.oem_code).includes(qOem)) ||
      (car.sku && car.sku.toLowerCase().includes(q)) ||
      (car.part_category && car.part_category.toLowerCase().includes(q)) ||
      (Array.isArray(car.compatible_makes) &&
        car.compatible_makes.some((m) => m.toLowerCase().includes(q))) ||
      (Array.isArray(car.compatible_models) &&
        car.compatible_models.some((m) => m.toLowerCase().includes(q)));

   const carExtra =
  typeof (car as any).extra_fields === "string"
    ? (() => {
        try {
          return JSON.parse((car as any).extra_fields);
        } catch {
          return null;
        }
      })()
    : (car as any).extra_fields;

const carType =
  (car as any).listing_type ||
  carExtra?.listing_type ||
  (car as any).vehicle_type ||
  "car";
const carCondition = (car as any).condition || carExtra?.condition;

const matchesListingType =
  selectedListingType === "ALL" ||
  carType === selectedListingType ||
  (selectedListingType === "damaged_for_parts" &&
    (carType === "damaged" || carCondition === "damaged")) ||
  (selectedListingType === "moto" && carType === "motorcycle");
    const matchesMake =
      selectedMake === "ALL_MAKES" ||
      car.make.trim().toLowerCase() === selectedMake.toLowerCase();

    const matchesModel =
      selectedModel === "ALL_MODELS" ||
      car.model.trim().toLowerCase() === selectedModel.toLowerCase();

    const matchesYearFrom = !yearFrom || car.year >= Number(yearFrom);
    const matchesYearTo = !yearTo || car.year <= Number(yearTo);

    const matchesPriceFrom = !priceFrom || car.price >= Number(priceFrom);
    const matchesPriceTo = !priceTo || car.price <= Number(priceTo);

    const matchesSteering =
      selectedSteering === "ALL" ||
      (selectedSteering === "LEFT" && (car.steering || "Ձախ") === "Ձախ") ||
      (selectedSteering === "RIGHT" && car.steering === "Աջ");

    const isCleared = car.customs_cleared !== false;
    const matchesCustoms =
      selectedCustoms === "ALL" ||
      (selectedCustoms === "YES" && isCleared) ||
      (selectedCustoms === "NO" && !isCleared);

    const matchesElectric =
      !onlyElectric ||
      car.fuel === "Էլեկտրական" ||
      car.fuel === "Հիբրիդ" ||
      car.make.toLowerCase() === "tesla" ||
      car.make.toLowerCase() === "zeekr" ||
      car.make.toLowerCase() === "byd";

    const matchesMoto = !onlyMoto || car.vehicle_type === "motorcycle";

    return (
      matchesSearch &&
      matchesListingType &&
      matchesMake &&
      matchesModel &&
      matchesYearFrom &&
      matchesYearTo &&
      matchesPriceFrom &&
      matchesPriceTo &&
      matchesSteering &&
      matchesCustoms &&
      matchesElectric &&
      matchesMoto
    );
  });

  return [...result].sort((a, b) => {
    const aTop = Boolean((a as any).is_top);
    const bTop = Boolean((b as any).is_top);
    if (aTop !== bTop) return aTop ? -1 : 1;

    if (sortBy === "price_asc") return a.price - b.price;
    if (sortBy === "price_desc") return b.price - a.price;
    if (sortBy === "year_desc") return b.year - a.year;
    return b.id - a.id;
  });
}, [
  cars,
  viewMode,
  user,
  favoriteIds,
  selectedSeller,
  searchQuery,
  selectedListingType,
  selectedMake,
  selectedModel,
  yearFrom,
  yearTo,
  priceFrom,
  priceTo,
  selectedSteering,
  selectedCustoms,
  onlyElectric,
  onlyMoto,
  sortBy,
  dashboardTab,
  adStatusFilter,
  aiMatchedIds,
]);
useEffect(() => {
  const activeTopCount = filteredCars.filter(
    (c) => c.top_until && new Date(c.top_until).getTime() > Date.now()
  ).length;
  const totalPages = Math.ceil(activeTopCount / 5);
  if (totalPages <= 1 || isTopHovered) return;

  const timer = setInterval(() => {
    setTopSlideIndex((prev) => (prev + 1) % totalPages);
  }, 7500);

  return () => clearInterval(timer);
}, [filteredCars, isTopHovered]);
  const myCarsCount = useMemo(() => {
    if (!user) return 0;
    return cars.filter((c) => c.user_id === user.id).length;
  }, [cars, user]);

  const activeFavoritesCount = useMemo(() => {
    if (!user) return 0;
    return cars.filter((c) => favoriteIds.includes(c.id)).length;
  }, [cars, favoriteIds, user]);

  const handleSaveCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsFormModalOpen(false);
      setIsAuthModalOpen(true);
      return;
    }

    const cleanMakeInput = make.trim();
    const cleanModelInput = model.trim();

    if (!cleanMakeInput) {
      alert("Խնդրում ենք մուտքագրել մակնիշը (օր.՝ Nissan, Toyota, Yamaha):");
      return;
    }

    if (!cleanModelInput) {
      alert("Խնդրում ենք մուտքագրել մոդելը:");
      return;
    }

    const matchedMake = formMakesList.find(
      (m) => m.toLowerCase() === cleanMakeInput.toLowerCase()
    );
    const finalMake = matchedMake || cleanMakeInput;

    const matchedModel = matchedMake
      ? activeDictionary[matchedMake].find(
          (mod) => mod.toLowerCase() === cleanModelInput.toLowerCase()
        )
      : undefined;
    const finalModel = matchedModel || cleanModelInput;

    const verifiedPhone = formatArmenianPhoneInput(
      user.user_metadata?.phone || phone
    );
    if (!isValidArmenianPhone(verifiedPhone)) {
      alert(
        "Հեռախոսահամարը պետք է լինի խիստ +374XXXXXXXX ձևաչափով (օր.՝ +374 XX XXXXXX)։ Թարմացրեք այն Պրոֆիլի կարգավորումներից։"
      );
      return;
    }

    if (!price) return;


if (!description.trim()) {
  alert("Խնդրում ենք լրացնել նկարագրությունը։");
  return;
}


    setSubmitting(true);

  try {
    // 1. Բեռնում ենք նոր նկարները (եթե կան)
    const uploadedUrls: string[] = [];
    if (imageFiles.length > 0) {
     for (const file of imageFiles) {
  const watermarkedFile = await addWatermarkToImage(file, "BuySellCars.am");
  const url = await uploadSingleImage(watermarkedFile, "car");
  uploadedUrls.push(url);
}
    }

    const combinedImages = [...existingImages, ...uploadedUrls].filter(
      (url) => url !== DEFAULT_CAR_IMAGE
    );
    const finalImages =
      combinedImages.length > 0 ? combinedImages : [DEFAULT_CAR_IMAGE];
    const mainImageUrl = finalImages[0];

    const currentUserName =
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Վաճառող";
    const currentUserAvatar = user.user_metadata?.avatar_url || "";
const partCond = String(listingExtra.part_condition ?? "").toLowerCase();
const listType = String(listingExtra.listing_type ?? "");
const resolvedCondition =
  listType === "parts"
    ? partCond.includes("damag") || partCond.includes("broken") || partCond.includes("parts")
      ? "damaged"
      : "clean"
    : listType === "damaged_car" || listType === "damaged_for_parts"
      ? "damaged"
      : listingExtra.condition || "clean";
    const carPayload = {
      vehicle_type: vehicleType,
      make: finalMake,
      model: finalModel,
      year: Number(year),
      price: Number(price),
      mileage: Number(String(mileage).replace(/[^\d]/g, "")) || 0,
      mileage_unit: mileageUnit,
      fuel,
      engine_volume: engineVolume.trim(),
      color: color.trim(),
      interior_color: interiorColor,
      headlights,
      wheels,
      exchange,
      transmission,
      body_type: bodyType,
      steering: vehicleType === "motorcycle" ? "Ձախ" : steering,
      customs_cleared: customsCleared,
      location: location.trim() || "Երևան",
      vin: vin.trim().toUpperCase(),
      currency,
      gas_equipment: gasEquipment,
      drivetrain,
      image_url: mainImageUrl,
      images: finalImages,
      description: description.trim(),
      phone: verifiedPhone,
      has_whatsapp: hasWhatsapp,
      has_viber: hasViber,
      seller_name: currentUserName,
      seller_avatar: currentUserAvatar,
      features,
      status: "moderation", // Միանգամից գնում է Մոդերացիա
      listing_type: listingExtra.listing_type,
    condition: resolvedCondition,
    show_vin: listingExtra.show_vin,
    availability: listingExtra.availability,
    region: listingExtra.region,
    city: listingExtra.city,
    is_exchangeable: listingExtra.is_exchangeable,
    damage_zones: listingExtra.damage_zones,
    engine_starts: listingExtra.engine_starts,
    is_drivable: listingExtra.is_drivable,
    interior_material: listingExtra.interior_material,
    sunroof_type: listingExtra.sunroof_type,
    comfort_features: listingExtra.comfort_features,
    part_category: listingExtra.part_category,
    oem_code: listingExtra.oem_code,
    oem_code_norm: normalizeOemCode(listingExtra.oem_code) || null,
    sku: listingExtra.sku,
    part_condition: listingExtra.part_condition,
    compatible_makes: listingExtra.compatible_makes,
    compatible_models: listingExtra.compatible_models,
    year_from: listingExtra.year_from,
    year_to: listingExtra.year_to,
    stock_qty: listingExtra.stock_qty,
    delivery_available: listingExtra.delivery_available,
    };

    // 2. Եթե նոր հայտարարություն է՝ ստուգում ենք լիմիտը
    let savedCarId: string | number;
    if (editingCar) {
      const { data, error: updateError } = await supabase
        .from("cars")
        .update(carPayload)
        .eq("id", editingCar.id)
        .select("id")
        .single();
      if (updateError) {
        throw new Error("Թարմացնելու սխալ: " + updateError.message);
      }
      savedCarId = data.id;
    } else {
      const userCarsCount = cars.filter((c) => c.user_id === user.id).length;
      const maxAllowed = getSellerMaxAds(user.id);
      const tier = getSellerTier(user.id);

      if (userCarsCount >= maxAllowed) {
        const msg =
          tier === "regular"
            ? `Սովորական օգտատերը կարող է տեղադրել առավելագույնը ${maxAllowed} անվճար հայտարարություն։`
            : `Ձեր սակագնային պլանով (${tier.toUpperCase()}) թույլատրվում է տեղադրել առավելագույնը ${maxAllowed} հայտարարություն։`;
        throw new Error(msg);
      }

      const { data, error: insertError } = await supabase
        .from("cars")
        .insert([{ ...carPayload, user_id: user.id, status: "moderation" }])
        .select("id")
        .single();
      if (insertError) {
        throw new Error("Բազայում պահպանելու սխալ. " + insertError.message);
      }
      savedCarId = data.id;
    }

    if (activeDraftId) {
      await supabase.from("drafts").delete().eq("id", activeDraftId);
      setDraftCars((prev) => prev.filter((d) => d.id !== activeDraftId));
      setActiveDraftId(null);
    }

    // Պահպանում ենք տվյալները ֆոնում AI ստուգման համար
    const snapshot = {
      id: savedCarId,
      title: `${finalMake} ${finalModel} ${year}`,
      description: description.trim(),
      imageUrls: combinedImages,
      draftData: {
        user_id: user.id,
        make: finalMake,
        model: finalModel,
        year: Number(year) || null,
        price: Number(price) || null,
        description: description.trim(),
      },
    };

    // 3. ԱՆՄԻՋԱՊԵՍ փակում ենք պատուհանը և ծանուցում
    resetFormFields();
    setIsFormModalOpen(false);
    setSubmitting(false);
    await fetchCars();

    alert(
      "Ձեր հայտարարությունն ուղարկվել է մոդերացիայի։ Արդյունքի մասին կծանուցվեք մոտ 2 րոպեից։"
    );

    // 4. Ֆոնում AI-ն ստուգում է + սպասում է նվազագույնը 2 րոպե (120000 ms)
    (async () => {
      const startTime = Date.now();
      const MIN_WAIT_MS = 2 * 60 * 1000;

      try {
        const modRes = await fetch("/api/gemini", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "moderate",
            data: {
              title: snapshot.title,
              description: snapshot.description,
              imageUrls: snapshot.imageUrls,
            },
          }),
        });

        const modData = await modRes.json();

        const elapsed = Date.now() - startTime;
        if (elapsed < MIN_WAIT_MS) {
          await new Promise((res) => setTimeout(res, MIN_WAIT_MS - elapsed));
        }

        if (!modRes.ok || modData.approved !== true) {
          throw new Error(
            `Հայտարարությունը մերժվել է AI մոդերացիայի կողմից․ ${
              modData.reason || "Անթույլատրելի բովանդակություն կամ անհամապատասխան նկար"
            }`
          );
        }

        // Անցավ մոդերացիան -> դարձնում ենք active
        await supabase
          .from("cars")
          .update({ status: "active" })
          .eq("id", snapshot.id);

        await fetchCars();
        alert(
          `Ձեր «${snapshot.title}» հայտարարությունը բարեհաջող անցել է մոդերացիան և արդեն հրապարակված է։`
        );
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Մոդերացիայի ժամանակ սխալ տեղի ունեցավ";

        // Մերժվեց -> ջնջում ենք cars-ից և գցում drafts
        await supabase.from("cars").delete().eq("id", snapshot.id);
        await supabase.from("drafts").insert([snapshot.draftData]);
        await fetchCars();

        alert(
          message +
            "\n\nՀայտարարությունը պահպանվել է «Սևագրեր» բաժնում՝ խմբագրելու համար։"
        );
      }
    })();
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Անհայտ սխալ տեղի ունեցավ";
    alert(message);
    setSubmitting(false);
  }
};

  const hasActiveFilters =
  Boolean(searchQuery) ||
  selectedMake !== "ALL_MAKES" ||
  selectedModel !== "ALL_MODELS" ||
  selectedListingType !== "ALL" ||
  Boolean(yearFrom) ||
  Boolean(yearTo) ||
  Boolean(priceFrom) ||
  Boolean(priceTo) ||
  selectedSteering !== "ALL" ||
  selectedCustoms !== "ALL" ||
  onlyElectric ||
  onlyMoto;
    
const mobileCategoryItems = [
  {
    key: "usa",
    title: t.catUsaTitle || "Մեքենաներ ԱՄՆ-ից",
    img: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=200&q=75",
    active: selectedCustoms === "NO" && selectedListingType === "ALL",
    onClick: () => {
      setOnlyElectric(false);
      setOnlyMoto(false);
      setSelectedListingType("ALL");
      setSearchQuery("");
      setSelectedCustoms(selectedCustoms === "NO" ? "ALL" : "NO");
    },
  },
  {
    key: "ev",
    title: t.catElectricTitle || "Էլեկտրական",
    img: "https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=200&q=75",
    active: onlyElectric,
    onClick: () => {
      const next = !onlyElectric;
      setOnlyElectric(next);
      setOnlyMoto(false);
      setSelectedListingType("ALL");
      if (next) setSelectedCustoms("ALL");
    },
  },
  {
    key: "moto",
    title: t.catMotoTitle || "Մոտոցիկլեր",
    img: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=200&q=75",
    active: onlyMoto || selectedListingType === "moto",
    onClick: () => {
      const next = !(onlyMoto || selectedListingType === "moto");
      setOnlyMoto(next);
      setOnlyElectric(false);
      setSelectedListingType(next ? "moto" : "ALL");
      setSelectedMake("ALL_MAKES");
      setSelectedModel("ALL_MODELS");
    },
  },
  {
    key: "truck",
    title: t.catTruckTitle || "Բեռնատարներ",
    img: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=200&q=75",
    active: selectedListingType === "truck",
    onClick: () => {
      const next = selectedListingType !== "truck";
      setOnlyMoto(false);
      setOnlyElectric(false);
      setSearchQuery("");
      setSelectedListingType(next ? "truck" : "ALL");
    },
  },
  {
    key: "bus",
    title: t.catBusTitle || "Ավտոբուսներ",
    img: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=200&q=75",
    active: selectedListingType === "bus",
    onClick: () => {
      const next = selectedListingType !== "bus";
      setOnlyMoto(false);
      setOnlyElectric(false);
      setSearchQuery("");
      setSelectedListingType(next ? "bus" : "ALL");
    },
  },
 
  {
    key: "damaged_for_parts",
    title: "Վթարված՝ մասերի",
    img: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=200&q=75",
    active: selectedListingType === "damaged_for_parts",
    onClick: () => {
      const next = selectedListingType !== "damaged_for_parts";
      setOnlyMoto(false);
      setOnlyElectric(false);
      setSearchQuery("");
      setSelectedListingType(next ? "damaged_for_parts" : "ALL");
    },
  },
  {
    key: "parts",
    title: "Պահեստամասեր",
    img: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=200&q=75",
    active: selectedListingType === "parts",
    onClick: () => {
      const next = selectedListingType !== "parts";
      setOnlyMoto(false);
      setOnlyElectric(false);
      setSelectedMake("ALL_MAKES");
      setSelectedModel("ALL_MODELS");
      setSearchQuery("");
      setSelectedListingType(next ? "parts" : "ALL");
    },
  },
];

const mobileCategoryPages = Array.from(
  { length: Math.ceil(mobileCategoryItems.length / 4) },
  (_, pageIdx) => {
    const start = pageIdx * 4;
    const slice = mobileCategoryItems.slice(start, start + 4);
    return slice.length < 4
      ? [...slice, ...mobileCategoryItems.slice(0, 4 - slice.length)]
      : slice;
  }
);

useEffect(() => {
  const timer = window.setInterval(() => {
    if (Date.now() < mobileCatPausedUntil) return;
    const el = mobileCatScrollRef.current;
    if (!el) return;

    const totalPages = mobileCategoryPages.length;
    if (totalPages <= 1) return;

    const nextPage = (mobileCatPage + 1) % totalPages;
    setMobileCatPage(nextPage);
    el.scrollTo({
      left: nextPage * el.clientWidth,
      behavior: "smooth",
    });
  }, 7000);

  return () => window.clearInterval(timer);
}, [mobileCatPage, mobileCatPausedUntil, mobileCategoryPages.length]);
useEffect(() => {
  const el = desktopCatScrollRef.current;
  if (!el || desktopCatPaused) return;

  const timer = window.setInterval(() => {
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;

    if (el.scrollLeft >= maxScroll - 4) {
      el.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      el.scrollBy({ left: 180, behavior: "smooth" });
    }
  }, 2600);

  return () => window.clearInterval(timer);
}, [desktopCatPaused]);
  const selectedCarImages = selectedCar ? getCarImages(selectedCar) : [];

  const currentUserDisplayName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Իմ էջը";
  const currentUserAvatar = user?.user_metadata?.avatar_url || "";
  const isUserVerified = Boolean(user?.email_confirmed_at);

  const renderHorizontalAdSlot = (
    adsList: AdBanner[],
    placement: AdPlacement
  ) => {
    if (adsList.length > 0) {
      const ad = adsList[adTick % adsList.length];
      const { displayPhone, telHref, externalUrl } = extractAdContact(ad);
      const adImgs = getAdImages(ad);
      const activeImg = adImgs[adTick % Math.max(1, adImgs.length)] || ad.image_url;
const rightImg = adImgs.length > 1 ? adImgs[(adTick + 1) % adImgs.length] : null;
const centerImg = adImgs.length > 2 ? adImgs[(adTick + 2) % adImgs.length] : null;
      return (
        <div className="relative overflow-hidden rounded-xl border border-amber-500/30 bg-slate-900 text-white shadow-sm">
          <div className="flex items-center justify-between gap-3 px-2.5 py-2 sm:px-3.5 sm:py-2 md:gap-6 md:px-6 md:py-4">
            {/* Ձախ կողմի փոքր նկար */}
            {activeImg && (
              <div className="w-16 h-12 sm:w-24 sm:h-14 md:w-44 md:h-28 rounded-lg overflow-hidden bg-black/40 shrink-0">
                {externalUrl ? (
                  <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                   <img src={activeImg} alt={ad.title} className="w-full h-full object-contain" />
                  </a>
                ) : (
                  <img src={activeImg} alt={ad.title} className="w-full h-full object-contain" />
                )}
              </div>
            )}

            {/* Մեջտեղի կոմպակտ տեքստ */}
            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[9px] font-bold px-1.5 py-0.2 rounded">
                  {t.adBadge}
                </span>
                <span className="text-[10px] text-amber-400/90 font-semibold truncate">
                  ★ BuySellCars Գործընկեր
                </span>
              </div>
              <h3 className="text-xs sm:text-sm md:text-2xl font-extrabold text-amber-400 truncate">
                {ad.title}
              </h3>
              {ad.subtitle && (
                <p className="text-[11px] md:text-sm text-slate-300 truncate md:whitespace-normal md:line-clamp-2">
                  {ad.subtitle}
                </p>
              )}
            </div>
{/* Մեջտեղի նկար (միայն համակարգչի համար) */}
          {centerImg && (
            <div className="hidden lg:block w-44 h-28 rounded-lg overflow-hidden bg-black/40 shrink-0">
              {externalUrl ? (
                <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                  <img src={centerImg} alt={ad.title} className="w-full h-full object-contain" />
                </a>
              ) : (
                <img src={centerImg} alt={ad.title} className="w-full h-full object-contain" />
              )}
            </div>
          )}
            {/* Աջ կողմի կոմպակտ կոճակներ */}
            <div className="flex items-center gap-1.5 shrink-0">
              {displayPhone && (
                <a
                  href={telHref}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                >
                  📞 <span className="hidden sm:inline">{displayPhone}</span>
                </a>
              )}
              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] px-2.5 py-1.5 rounded-lg whitespace-nowrap"
                >
                  Դիտել ↗
                </a>
              )}
            </div>
            {/* Աջ կողմի երկրորդ կոմպակտ նկարը */}
{rightImg && (
 <div className="hidden md:block md:w-44 md:h-28 rounded-lg overflow-hidden bg-black/40 shrink-0">
    {externalUrl ? (
      <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
        <img src={rightImg} alt={ad.title} className="w-full h-full object-cover md:object-contain" />
      </a>
    ) : (
      <img src={rightImg} alt={ad.title} className="w-full h-full object-cover md:object-contain" />
    )}
  </div>
)}
          </div>
        </div>
      );
    }

    return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-sm shrink-0">📢</span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-800 truncate">{t.adPlaceholderTitle}</p>
          <p className="text-[10px] text-slate-500 truncate">{t.adPlaceholderSub}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setAdPlacement(placement);
              setIsAdsModalOpen(true);
            }}
            className="bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg cursor-pointer"
          >
            +
          </button>
        )}
        <a
          href="https://t.me/buysellcars_am"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
        >
          Telegram
        </a>
        <a
          href="https://wa.me/37433412444?text=%D4%B2%D5%A1%D6%80%D6%87%20%D5%B1%D5%A5%D5%A6%2C%20%D5%B8%D6%82%D5%A6%D5%B8%D6%82%D5%B4%20%D5%A5%D5%B4%20%D5%A3%D5%B8%D5%BE%D5%A1%D5%A6%D5%A4%20%D5%BF%D5%A5%D5%B2%D5%A1%D5%A4%D6%80%D5%A5%D5%AC%20BuySellCars.am-%D5%B8%D6%82%D5%B4"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
        >
          WhatsApp
        </a>
        <a
          href="mailto:buy4sell.am@gmail.com?subject=%D4%B3%D5%B8%D5%BE%D5%A1%D5%A6%D5%A4%20BuySellCars.am-%D5%B8%D6%82%D5%B4"
          className="bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg transition"
        >
          Mail
        </a>
      </div>
    </div>
  );
};

  const renderSideAdSlot = (
    ad: AdBanner | undefined,
    placement: "left_1" | "left_2" | "right_1" | "right_2"
  ) => {
    if (ad) {
      const { displayPhone, telHref, externalUrl } = extractAdContact(ad);
      const adImgs = getAdImages(ad);
      const activeImg = adImgs[adTick % Math.max(1, adImgs.length)] || ad.image_url;

      return (
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-b from-slate-950 via-zinc-900 to-slate-900 text-white shadow-md hover:shadow-lg transition">
          <span className="absolute top-2.5 right-2.5 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded z-10">
            {t.adBadge}
          </span>

          {activeImg && (
  <div className="relative overflow-hidden border-b border-white/10">
    {externalUrl ? (
      <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="block group">
        <img
          src={activeImg}
          alt={ad.title}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        />
      </a>
    ) : (
      <img
        src={activeImg}
        alt={ad.title}
        className="w-full h-48 object-cover"
      />
    )}
  </div>
)}

          <div className="p-4 space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400/85">
              ★ BuySellCars Գործընկեր
            </div>
            <h4 className="font-black text-base text-amber-400 leading-snug line-clamp-2">
              {ad.title}
            </h4>
            {ad.subtitle && (
              <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                {ad.subtitle}
              </p>
            )}

            <div className="pt-1 space-y-2">
              {displayPhone && (
                <a
                  href={telHref}
                  className="w-full text-center text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <span>📞</span>
                  <span>{displayPhone}</span>
                </a>
              )}
              {externalUrl && (
  <a
    href={externalUrl}
    target="_blank"
    rel="noopener noreferrer"
    className="block w-full text-center text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 py-2 rounded-xl transition-colors"
  >
    Դիտել էջը ↗
  </a>
)}
            </div>
          </div>
        </div>
      );
    }

    return (
    <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white/95 p-4 text-center space-y-2.5 shadow-sm">
      <div className="w-9 h-9 mx-auto rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg">
        📢
      </div>
      <div>
        <p className="text-xs font-bold text-slate-800">{t.adPlaceholderTitle}</p>
        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{t.adPlaceholderSub}</p>
      </div>

      {/* Կապի կոճակներ՝ Telegram, WhatsApp, Mail */}
      <div className="grid grid-cols-3 gap-1.5 pt-1">
        <a
          href="https://t.me/buysellcars_am"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center py-1.5 px-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-[11px] font-bold transition"
        >
          Telegram
        </a>
        <a
          href="https://wa.me/37433412444?text=%D4%B2%D5%A1%D6%80%D6%87%20%D5%B1%D5%A5%D5%A6%2C%20%D5%B8%D6%82%D5%A6%D5%B8%D6%82%D5%B4%20%D5%A5%D5%B4%20%D5%A3%D5%B8%D5%BE%D5%A1%D5%A6%D5%A4%20%D5%BF%D5%A5%D5%B2%D5%A1%D5%A4%D6%80%D5%A5%D5%AC%20BuySellCars.am-%D5%B8%D6%82%D5%B4"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center py-1.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold transition"
        >
          WhatsApp
        </a>
        <a
          href="mailto:buy4sell.am@gmail.com?subject=%D4%B3%D5%B8%D5%BE%D5%A1%D5%A6%D5%A4%20BuySellCars.am-%D5%B8%D6%82%D5%B4"
          className="flex items-center justify-center py-1.5 px-2 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold transition"
        >
          Mail
        </a>
      </div>

      {isAdmin && (
        <button
          type="button"
          onClick={() => {
            setAdPlacement(placement);
            setIsAdsModalOpen(true);
          }}
          className="w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold py-2 rounded-xl transition cursor-pointer mt-1"
        >
          + Տեղադրել գովազդ
        </button>
      )}
    </div>
  );
};

  const activeThreadObj =
    conversationThreads.find((t) => t.key === activeThreadKey) || draftThread;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col">
      {/* Լեզվի ընտրության պատուհան */}
      {isLangModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 text-center">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-6">
              Ընտրեք ձեր լեզուն
            </h2>

            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => handleSelectLanguage("hy")}
                className={`flex flex-col items-center justify-center py-5 px-2 rounded-2xl border-2 transition cursor-pointer hover:shadow-md ${
                  lang === "hy"
                    ? "border-blue-500 bg-blue-50/40"
                    : "border-slate-200 hover:border-blue-300 bg-white"
                }`}
              >
                <svg className="w-9 h-6 rounded-sm shadow-xs mb-3" viewBox="0 0 3 2">
                  <rect width="3" height="2" fill="#F2A800" />
                  <rect width="3" height="1.333" fill="#0033A0" />
                  <rect width="3" height="0.667" fill="#D90012" />
                </svg>
                <span className="text-xs sm:text-sm font-semibold text-slate-800">
                  Հայերեն
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectLanguage("ru")}
                className={`flex flex-col items-center justify-center py-5 px-2 rounded-2xl border-2 transition cursor-pointer hover:shadow-md ${
                  lang === "ru"
                    ? "border-blue-500 bg-blue-50/40"
                    : "border-slate-200 hover:border-blue-300 bg-white"
                }`}
              >
                <svg className="w-9 h-6 rounded-sm shadow-xs mb-3 border border-slate-100" viewBox="0 0 3 2">
                  <rect width="3" height="2" fill="#D52B1E" />
                  <rect width="3" height="1.333" fill="#0039A6" />
                  <rect width="3" height="0.667" fill="#FFFFFF" />
                </svg>
                <span className="text-xs sm:text-sm font-semibold text-slate-800">
                  Русский
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectLanguage("en")}
                className={`flex flex-col items-center justify-center py-5 px-2 rounded-2xl border-2 transition cursor-pointer hover:shadow-md ${
                  lang === "en"
                    ? "border-blue-500 bg-blue-50/40"
                    : "border-slate-200 hover:border-blue-300 bg-white"
                }`}
              >
                <svg className="w-9 h-6 rounded-sm shadow-xs mb-3" viewBox="0 0 60 30">
                  <rect width="60" height="30" fill="#B22234" />
                  <path d="M0 4.6h60M0 13.8h60M0 23.1h60" stroke="#fff" strokeWidth="2.3" />
                  <rect width="26" height="16.1" fill="#3C3B6E" />
                </svg>
                <span className="text-xs sm:text-sm font-semibold text-slate-800">
                  English
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-50 w-full">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <button
 onClick={() => {
  setSelectedSeller(null);
  setViewMode("all");
  resetFilters();
}}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base sm:text-lg">
              BS
            </div>
            <span className="text-base sm:text-xl font-bold tracking-tight text-slate-900">
              BuySell<span className="text-blue-600">Cars</span>
            </span>
          </button>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsLangModalOpen(true)}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-2 rounded-lg text-xs transition cursor-pointer flex items-center gap-1 shrink-0"
              title="Change Language"
            >
              <span>🌐</span>
              <span className="uppercase">{lang === "hy" ? "ՀԱՅ" : lang === "ru" ? "РУС" : "ENG"}</span>
            </button>
<button
                type="button"
                onClick={() => {
                  const firstOwnCar = cars.find((c) => walletUser && c.user_id === walletUser.id);
                  if (firstOwnCar) setSelectedTopCarId(firstOwnCar.id);
                  setIsServicesModalOpen(true);
                }}
                className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs sm:text-sm font-semibold px-2.5 sm:px-3 py-1.5 rounded-lg shadow-sm transition cursor-pointer"
                title="TOP, VIP և Դիլեր ծառայություններ"
              >
                <span>✨</span>
                <span className="hidden md:inline">Ծառայություններ</span>
              </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsAdsModalOpen(true)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-semibold px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap flex items-center gap-1"
              >
                <span>📢</span>
                <span className="hidden md:inline">{t.adsBtn}</span>
              </button>
            )}
{isAdmin && (
            <button
              type="button"
              onClick={() => {
                setShowAdminModal(true);
                fetchAdminProfiles();
              }}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-amber-500/40 font-bold px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm transition"
              title="Օգտատերերի կառավարում"
            >
              <span>⚙️</span>
              <span className="hidden md:inline">Կառավարում</span>
            </button>
          )}
            {user && (
              <button
                type="button"
                onClick={() => {
                  setDraftThread(null);
                  if (conversationThreads.length > 0 && !activeThreadKey) {
                    const first = conversationThreads[0];
                    setActiveThreadKey(first.key);
                    markThreadAsRead(first.key);
                  }
                  setIsChatModalOpen(true);
                }}
                className="relative bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap flex items-center gap-1"
              >
                <span>💬</span>
                <span className="hidden md:inline">{t.messagesBtn}</span>
                {totalUnreadMessages > 0 && (
                  <span className="bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                    {totalUnreadMessages}
                  </span>
                )}
              </button>
            )}

            {user ? (
              <>
                <button
                  onClick={() => {
                    setSelectedSeller(null);
                    setViewMode(viewMode === "my" ? "all" : "my");
                  }}
                  className={`hidden sm:flex items-center gap-1.5 font-medium px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm transition cursor-pointer ${
  viewMode === "my"
    ? "bg-blue-50 text-blue-700 border border-blue-200"
    : "bg-slate-100 hover:bg-slate-200 text-slate-700"
}`}
                >
                  {currentUserAvatar ? (
                    <img
                      src={currentUserAvatar}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover border border-slate-300"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {getInitials(currentUserDisplayName)}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {currentUserDisplayName}
                  </span>
                  <span>({myCarsCount})</span>
                </button>
                <button
                  onClick={() => setIsTopupModalOpen(true)}
                className="flex items-center gap-1.5 whitespace-nowrap bg-emerald-50 hover:bg-emerald-100 text-emerald-700..."
                  title="Լիցքավորել բալանսը"
                >
                  <span>💳 {walletBalance.toLocaleString()} ֏</span>
                  <span className="bg-emerald-600 text-white rounded-md px-1.5 py-0.5 text-[10px]">+</span>
                </button>
                <button
  onClick={handleLogout}
  className="hidden sm:inline-flex text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-medium..."
>
  {t.logoutBtn}
</button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthReasonMessage("");
                  setPendingActionAfterAuth(null);
                  setPendingFavoriteCarId(null);
                  setAuthError("");
                  setVerificationSentTo("");
                  setAuthPhone("+374");
                  setIsAuthModalOpen(true);
                }}
                className="text-slate-700 hover:text-blue-600 bg-slate-100 hover:bg-slate-200 font-medium px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer"
              >
                {t.loginBtn}
              </button>
            )}

           <button
  onClick={handleOpenAddModal}
  className="hidden sm:inline-flex bg-blue-600 hover:bg-blue-700 text-white font-medium px-3 sm:px-4 py-2 rounded-lg te..."
>
  {t.addBtn}
</button>
          </div>
        </div>
      </header>
{/* Մոբայլի ներքևի ֆիքսված մենյու */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around bg-white border-t border-slate-200 py-2 px-1 md:hidden shadow-[0_-2px_10px_rgba(0,0,0,0.08)]">
        <button
          type="button"
          onClick={() => {
            setSelectedSeller(null);
            setViewMode("all");
            resetFilters();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className={`flex flex-col items-center text-[11px] font-medium ${
            viewMode === "all" ? "text-blue-600" : "text-slate-500"
          }`}
        >
          <span className="text-lg">🏠</span>
          <span>Գլխավոր</span>
        </button>

        <button
          type="button"
          onClick={handleOpenFavoritesTab}
          className={`flex flex-col items-center text-[11px] font-medium ${
            viewMode === "favorites" ? "text-rose-600" : "text-slate-500"
          }`}
        >
          <span className="text-lg">♥</span>
          <span>Ընտրված</span>
        </button>

        {/* Կենտրոնական վառ «Ավելացնել» կոճակ */}
        <button
          type="button"
          onClick={handleOpenAddModal}
          className="flex flex-col items-center text-[11px] font-bold text-blue-600 -mt-5"
        >
          <div className="bg-blue-600 text-white w-11 h-11 rounded-full flex items-center justify-center shadow-lg text-2xl leading-none">
            +
          </div>
          <span className="mt-0.5">Ավելացնել</span>
        </button>

        {user ? (
          <button
            type="button"
            onClick={() => {
              setSelectedSeller(null);
              setViewMode(viewMode === "my" ? "all" : "my");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`flex flex-col items-center text-[11px] font-medium ${
              viewMode === "my" ? "text-blue-600" : "text-slate-500"
            }`}
          >
            <span className="text-lg">👤</span>
            <span>Իմ էջը</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setAuthReasonMessage("");
              setPendingActionAfterAuth(null);
              setPendingFavoriteCarId(null);
              setAuthError("");
              setVerificationSentTo("");
              setAuthPhone("+");
              setIsAuthModalOpen(true);
            }}
            className="flex flex-col items-center text-[11px] font-medium text-slate-500"
          >
            <span className="text-lg">🔑</span>
            <span>Մուտք</span>
          </button>
        )}
      </nav>
      {/* «Իմ էջը» բաժնի պրոֆիլի վահանակ */}
      {viewMode === "my" && user && (
        <section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-8 px-3 sm:px-6 w-full">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {currentUserAvatar ? (
                <img
                  src={currentUserAvatar}
                  alt={currentUserDisplayName}
                  className="w-16 h-16 rounded-full object-cover border-2 border-blue-400 shrink-0 shadow-lg"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold shrink-0 shadow-lg border-2 border-blue-400">
                  {getInitials(currentUserDisplayName)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold">
                    {currentUserDisplayName}
                  </h1>
                  <span className="bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                    🔥 TOP՝ {freeTopsLeft}
                  </span>
                  {isUserVerified && (
                    <span className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      ✓ Հաստատված է
                    </span>
                  )}
                  <span className="bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs px-2.5 py-0.5 rounded-full">
                    {myCarsCount}
                  </span>
                </div>
                <div className="text-slate-300 text-xs sm:text-sm mt-1.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-x-2">
                <span className="truncate max-w-full">{user.email}</span>
                {user.user_metadata?.phone && (
                  <span className="text-slate-200 font-medium">
                    <span className="hidden sm:inline text-slate-400 mr-1.5">•</span>
                    {user.user_metadata.phone}
                    {user.user_metadata?.has_whatsapp && " • WhatsApp"}
                    {user.user_metadata?.has_viber && " • Viber"}
                  </span>
                )}
              </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenProfileSettings}
                className="bg-white text-slate-900 hover:bg-slate-100 font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer shadow"
              >
                ⚙️ Պրոֆիլի կարգավորումներ
              </button>
              <button
  type="button"
  onClick={handleLogout}
  className="sm:hidden bg-rose-500/20 border border-rose-400/40 text-rose-100 hover:bg-rose-500/30 font-semibold px-4 py-2.5 rounded-xl text-sm transition cursor-pointer"
>
  {t.logoutBtn}
</button>
            </div>
          </div>
        </section>
      )}

      {/* Վաճառողի էջի վերնագիր */}
      {viewMode === "seller" && selectedSeller && (
        <section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-8 px-3 sm:px-6 w-full">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {selectedSeller.avatar ? (
                <img
                  src={selectedSeller.avatar}
                  alt={selectedSeller.name || "Վաճառող"}
                  className="w-16 h-16 rounded-full object-cover border-2 border-blue-400 shrink-0 shadow-lg"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-xl font-bold shrink-0 shadow-lg border-2 border-blue-400">
                  {getInitials(selectedSeller.name || "Վաճառող")}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold">
                    {selectedSeller.name || "Վաճառող"}
                  </h1>
                  <span className="bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs px-2.5 py-0.5 rounded-full">
                    {filteredCars.length}
                  </span>
                </div>
                <p className="text-slate-300 text-sm mt-1">
                  <a
                    href={`tel:${selectedSeller.phone}`}
                    className="text-white font-semibold underline hover:text-blue-300"
                  >
                    {selectedSeller.phone}
                  </a>
                  {selectedSeller.location && ` • ${selectedSeller.location}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={`tel:${selectedSeller.phone}`}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2.5 rounded-xl text-xs sm:text-sm transition"
              >
                📞 {selectedSeller.phone}
              </a>
              <button
                onClick={() => {
                  setSelectedSeller(null);
                  setViewMode("all");
                }}
                className="bg-white/10 hover:bg-white/20 text-white font-medium px-4 py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer"
              >
                {t.backToAll}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Buysellcars ոճի կոմպակտ որոնման վահանակ + 10 կատեգորիա */}
      {viewMode === "all" && (
        <section className="bg-white border-b border-slate-200 py-3 px-3 sm:px-6 lg:px-8">
          <div className="max-w-[1600px] mx-auto space-y-3">
            {/* 1. Մեկ կոմպակտ որոնման տող + ֆիլտրեր */}
            <div className="bg-slate-100/90 p-2 rounded-2xl border border-slate-200/80">
             <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder={t.quickSearchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                   className="w-full h-10 pl-3.5 pr-20 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl outline-none focus:border-blue-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                     className="absolute right-11 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
                    >
                      ✕
                    </button>
                  )}
                 <button
  type="button"
  onClick={() => setShowFilters((prev) => !prev)}
  aria-label="Ֆիլտրեր"
  title="Ֆիլտրեր"
  className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg border transition flex items-center justify-center shrink-0 cursor-pointer ${
  showFilters
    ? "bg-blue-600 text-white border-blue-600"
    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
}`}
>
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
</button>
                </div>
               <div className="grid grid-cols-2 lg:flex items-center gap-1.5 lg:mr-2 w-full lg:w-auto shrink-0">
<button
                  type="button"
                  onClick={() => {
  setAiMatchedIds(null);
}}
  
                 className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm px-4 h-10 rounded-xl transition cursor-pointer shrink-0 whitespace-nowrap flex items-center justify-center gap-1.5"
                >
                  🔍 Որոնել
                </button>
                <button
                    type="button"
                    disabled={!searchQuery.trim()}
                    onClick={async () => {
  if (!searchQuery.trim() || aiSearching) return;
  setAiSearching(true);
  try {
  const catalog = cars.map((c: any) => {
  const { photos, image_urls, images, image, ...rest } = c;
  return { ...rest, description: (rest.description || "").slice(0, 150) };
});
    const res = await fetch("/api/gemini", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "parse_search",
        query: searchQuery,
        cars: catalog,
      }),
    });
    const data = await res.json();
    if (Array.isArray(data.matchedIds)) {
  if (data.cleanQuery) setSearchQuery(data.cleanQuery);
  setAiSuggestion(data.suggestion || "");
  setAiMatchedIds(data.matchedIds.length > 0 ? data.matchedIds : null);
    } else if (data.error) {
      alert("AI error: " + data.error);
    }
  } catch (err) {
    console.error(err);
  } finally {
    setAiSearching(false);
  }
}}
                    title="Խելացի որոնում Gemini AI-ով"
                 className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm px-4 h-10 rounded-xl transition cursor-pointer shrink-0 whitespace-nowrap flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                 {aiSearching ? "⏳ AI..." : "🤖 Ai որոնում"}
                  </button>
                  </div>
        <div className="hidden lg:flex items-center gap-1.5 min-w-0 flex-1">
        <button
          type="button"
          aria-label="Scroll left"
          onClick={() => {
            setDesktopCatPaused(true);
            desktopCatScrollRef.current?.scrollBy({ left: -240, behavior: "smooth" });
            window.setTimeout(() => setDesktopCatPaused(false), 4000);
          }}
          className="shrink-0 w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
        >
          ‹
        </button>

        <div
          ref={desktopCatScrollRef}
          onMouseEnter={() => setDesktopCatPaused(true)}
          onMouseLeave={() => setDesktopCatPaused(false)}
          onTouchStart={() => setDesktopCatPaused(true)}
          onTouchEnd={() => window.setTimeout(() => setDesktopCatPaused(false), 4000)}
          className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto touch-pan-x scroll-smooth py-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
 {/* ԱՄՆ-ից */}
        <button
          type="button"
          onClick={() => {
            setOnlyElectric(false);
            setOnlyMoto(false);
            setSelectedListingType("ALL");
            setSearchQuery("");
            setSelectedCustoms(selectedCustoms === "NO" ? "ALL" : "NO");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            selectedCustoms === "NO" && selectedListingType === "ALL"
              ? "bg-blue-50 border-blue-400 ring-1 ring-blue-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=200&q=75"
            alt="USA"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            {t.catUsaTitle}
          </span>
        </button>

        {/* Էլեկտրական */}
        <button
          type="button"
          onClick={() => {
            const next = !onlyElectric;
            setOnlyElectric(next);
            setOnlyMoto(false);
            setSelectedListingType("ALL");
            if (next) setSelectedCustoms("ALL");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            onlyElectric
              ? "bg-emerald-50 border-emerald-400 ring-1 ring-emerald-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=200&q=75"
            alt="EV"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            {t.catElectricTitle || "Էլեկտրական"}
          </span>
        </button>

        {/* Մոտոցիկլներ */}
        <button
          type="button"
          onClick={() => {
            const next = !(onlyMoto || selectedListingType === "moto");
            setOnlyMoto(next);
            setOnlyElectric(false);
            setSelectedListingType(next ? "moto" : "ALL");
            setSelectedMake("ALL_MAKES");
            setSelectedModel("ALL_MODELS");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            onlyMoto || selectedListingType === "moto"
              ? "bg-orange-50 border-orange-400 ring-1 ring-orange-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=200&q=75"
            alt="Moto"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            {t.catMotoTitle || "Մոտոցիկլներ"}
          </span>
        </button>

       {/* Բեռնատարներ */}
        <button
          type="button"
          onClick={() => {
            const next = selectedListingType !== "truck";
            setOnlyMoto(false);
            setOnlyElectric(false);
            setSearchQuery("");
            setSelectedListingType(next ? "truck" : "ALL");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            selectedListingType === "truck"
              ? "bg-sky-50 border-sky-400 ring-1 ring-sky-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=200&q=75"
            alt="Trucks"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            Բեռնատարներ
          </span>
        </button>

        {/* Ավտոբուսներ */}
        <button
          type="button"
          onClick={() => {
            const next = selectedListingType !== "bus";
            setOnlyMoto(false);
            setOnlyElectric(false);
            setSearchQuery("");
            setSelectedListingType(next ? "bus" : "ALL");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            selectedListingType === "bus"
              ? "bg-indigo-50 border-indigo-400 ring-1 ring-indigo-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=200&q=75"
            alt="Buses"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            Ավտոբուսներ
          </span>
        </button>

        {/* Վթարված՝ */}
        <button
          type="button"
          onClick={() => {
            const next = selectedListingType !== "damaged_for_parts";
            setOnlyMoto(false);
            setOnlyElectric(false);
            setSearchQuery("");
            setSelectedListingType(next ? "damaged_for_parts" : "ALL");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            selectedListingType === "damaged_for_parts"
              ? "bg-rose-50 border-rose-400 ring-1 ring-rose-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=200&q=75"
            alt="Damaged"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            Վթարված՝
          </span>
        </button>

        {/* Պահեստամասեր */}
        <button
          type="button"
          onClick={() => {
            const next = selectedListingType !== "parts";
            setOnlyMoto(false);
            setOnlyElectric(false);
            setSelectedMake("ALL_MAKES");
            setSelectedModel("ALL_MODELS");
            setSearchQuery("");
            setSelectedListingType(next ? "parts" : "ALL");
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 whitespace-nowrap ${
            selectedListingType === "parts"
              ? "bg-indigo-50 border-indigo-400 ring-1 ring-indigo-300"
              : "bg-slate-50 hover:bg-slate-100 border-slate-200/80"
          }`}
        >
          <img
            src="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=200&q=75"
            alt="Parts"
            className="w-8 h-7 rounded-md object-cover shrink-0"
          />
          <span className="font-bold text-xs text-slate-800 leading-tight whitespace-nowrap">
            Պահեստամասեր
          </span>
        </button>
</div>
<button
          type="button"
          aria-label="Scroll right"
          onClick={() => {
            setDesktopCatPaused(true);
            desktopCatScrollRef.current?.scrollBy({ left: 240, behavior: "smooth" });
            window.setTimeout(() => setDesktopCatPaused(false), 4000);
          }}
          className="shrink-0 w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
        >
          ›
        </button>
</div>
</div>
          </div>
         
                {/* Ձեռքով որոնման և ֆիլտրերի վահանակ */}
{showFilters && (
  <div
    className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
    onClick={() => setShowFilters(false)}
  >
    <div
      className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl sm:max-w-3xl sm:rounded-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Վերնագիր */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5 sm:px-6">
        <h3 className="text-base font-semibold sm:text-lg">
          {t.manualFiltersTitle || "Ձեռքով որոնում և ֆիլտրեր"}
        </h3>
        <button
          type="button"
          onClick={() => setShowFilters(false)}
          aria-label="Փակել"
          className="rounded-lg px-2.5 py-1 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          ✕
        </button>
      </div>

      {/* Scroll միայն ներսում */}
      <div className="grid grid-cols-1 gap-4 overflow-y-auto px-4 py-4 pb-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs text-slate-400">Մակնիշ</label>
          <select
            value={selectedMake}
            onChange={(e) => handleMakeChange(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
          >
            <option value="ALL_MAKES">Բոլոր մակնիշները</option>
            {/* Այստեղ թող քո մակնիշների option-ները */}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Մոդել</label>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
          >
            <option value="ALL_MODELS">Բոլոր մոդելները</option>
            {/* Այստեղ թող քո մոդելների option-ները */}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Դասավորել</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
          >
            <option value="newest">Նորերը սկզբում</option>
            <option value="price_asc">Գին՝ աճման կարգով</option>
            <option value="price_desc">Գին՝ նվազման կարգով</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Տարի (սկսած)</label>
            <input
              type="number"
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value)}
              placeholder="1990"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Տարի (մինչև)</label>
            <input
              type="number"
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value)}
              placeholder="2026"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Գին սկսած ($)</label>
            <input
              type="number"
              value={priceFrom}
              onChange={(e) => setPriceFrom(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Գին մինչև ($)</label>
            <input
              type="number"
              value={priceTo}
              onChange={(e) => setPriceTo(e.target.value)}
              placeholder="100000"
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Մաքսազերծված</label>
          <select
            value={selectedCustoms}
            onChange={(e) => setSelectedCustoms(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
          >
            <option value="ALL">Կարևոր չէ</option>
            <option value="YES">Այո</option>
            <option value="NO">Ոչ</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Ղեկ</label>
          <select
            value={selectedSteering}
            onChange={(e) => setSelectedSteering(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-base text-white sm:text-sm"
          >
            <option value="ALL">Ցանկացած</option>
            <option value="LEFT">Ձախ</option>
            <option value="RIGHT">Աջ</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-2">
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={onlyElectric}
              onChange={(e) => setOnlyElectric(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600"
            />
            Միայն էլեկտրական
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={onlyMoto}
              onChange={(e) => setOnlyMoto(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600"
            />
            Միայն մոտոցիկլ
          </label>
        </div>
      </div>

      {/* Ֆիքսված ներքևի վահանակ */}
      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
            handleMakeChange("ALL_MAKES");
            setSelectedModel("ALL_MODELS");
            setYearFrom("");
            setYearTo("");
            setPriceFrom("");
            setPriceTo("");
            setSelectedCustoms("ALL");
            setSelectedSteering("ALL");
            setOnlyElectric(false);
            setOnlyMoto(false);
            setSearchQuery("");
            setSortBy("newest");
          }}
          className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
        >
          Մաքրել
        </button>
        <button
          type="button"
          onClick={() => setShowFilters(false)}
          className="flex-1 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 sm:flex-initial"
        >
          Կիրառել
        </button>
      </div>
    </div>
  </div>
)}
              </div>
            
        </section>
      )}
<div className="lg:hidden mt-2">
  <div
    ref={mobileCatScrollRef}
    onTouchStart={() => setMobileCatPausedUntil(Date.now() + 12000)}
    onScroll={() => {
      const el = mobileCatScrollRef.current;
      if (!el || !el.clientWidth) return;
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      if (idx !== mobileCatPage) setMobileCatPage(idx);
    }}
    className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-3 pb-1 scroll-smooth"
  >
    {mobileCategoryPages.map((page, pageIdx) => (
      <div
        key={pageIdx}
        className="w-full shrink-0 snap-start grid grid-cols-2 gap-2.5"
      >
        {page.map((cat) => (
          <button
           key={`${pageIdx}-${cat.key}`}
            type="button"
            onClick={cat.onClick}
            className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition cursor-pointer ${
              cat.active
                ? "bg-blue-50 border-blue-400 ring-1 ring-blue-300"
                : "bg-white hover:bg-slate-50 border-slate-200/90 shadow-xs"
            }`}
          >
            <img
              src={cat.img}
              alt={cat.title}
              className="w-14 h-10 rounded-xl object-cover shrink-0"
            />
            <span className="font-bold text-sm text-slate-800 leading-snug line-clamp-2">
              {cat.title}
            </span>
          </button>
        ))}
      </div>
    ))}
  </div>
</div>
      {/* Հիմնական բովանդակություն */}
<div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-6 flex-1 w-full flex flex-col xl:flex-row gap-6 items-start">
 {/* Mobile-ում ձախ (և մյուս կողային) գովազդները տեսանելի են միայն կաբինետից դուրս */}
      {viewMode !== "my" && mobileSideAdsList.length > 0 && (
        <div className="xl:hidden space-y-3 w-full">
          {renderHorizontalAdSlot(mobileSideAdsList, "left_1")}
        </div>
      )}

      {/* Ձախ հատված՝ վերևում լայն հորիզոնական գովազդ, ներքևում՝ ձախ սյուն + հայտարարություններ */}
      <div className="flex-1 min-w-0 w-full flex flex-col gap-6">
        {viewMode !== "my" && (
          <div className="w-full">
            {renderHorizontalAdSlot(topAdsList, "top")}
          </div>
        )}

        <div className="flex flex-col xl:flex-row gap-6 items-start">
          {viewMode !== "my" && (
            <aside className="hidden xl:flex flex-col gap-4 w-48 2xl:w-52 shrink-0 sticky top-20">
              {renderSideAdSlot(activeLeftAd1, "left_1")}
              {renderSideAdSlot(activeLeftAd2, "left_2")}
            </aside>
          )}
          <main className="flex-1 min-w-0 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            {viewMode !== "all" && (
              <button
                onClick={() => {
                  setSelectedSeller(null);
                  setViewMode("all");
                }}
                className="text-xs text-blue-600 hover:underline font-medium cursor-pointer"
              >
                {t.backToAll}
              </button>
            )}
          </div>

          {viewMode !== "my" && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">{t.sortByLabel}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="newest">{t.sortNewest}</option>
                <option value="price_asc">{t.sortPriceAsc}</option>
                <option value="price_desc">{t.sortPriceDesc}</option>
                <option value="year_desc">{t.sortYearDesc}</option>
              </select>
            </div>
          )}
        </div>

        {/* Անձնական կաբինետի վահանակ (միայն viewMode === "my" դեպքում) */}
        {viewMode === "my" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  Անձնական կաբինետ
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Կառավարեք ձեր հայտարարությունները, սևագրերը, դիտումները և TOP ծառայությունները
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl transition cursor-pointer shadow-sm"
              >
                <span>+ Նոր հայտարարություն</span>
              </button>
            </div>

            {/* Կաբինետի 4 հիմնական ներդիրները */}
            <div className="flex flex-wrap items-center gap-2 pt-4">
              <button
                type="button"
                onClick={() => setDashboardTab("ads")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  dashboardTab === "ads"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Իմ հայտարարությունները ({filteredCars.length + draftCars.length})
              </button>

              <button
                type="button"
                onClick={() => setDashboardTab("stats")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  dashboardTab === "stats"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Դիտումներ և վիճակագրություն
              </button>

              <button
                type="button"
                onClick={() => setDashboardTab("services")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  dashboardTab === "services"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Ծառայություններ / TOP (
                {
                  filteredCars.filter(
                    (c) => c.top_until && new Date(c.top_until).getTime() > Date.now()
                  ).length
                }
                )
              </button>
          <button
  type="button"
  onClick={handleOpenFavoritesTab}
  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer bg-slate-100 text-slate-700 hover:bg-slate-200"
>
  ♥ {t.favoritesBtn} ({activeFavoritesCount})
</button>

              <button
                type="button"
                onClick={() => setDashboardTab("settings")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  dashboardTab === "settings"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Կարգավորումներ
              </button>
            </div>

            {/* Ենթաֆիլտրեր՝ միայն «Իմ հայտարարությունները» ներդիրի համար */}
            {dashboardTab === "ads" && (
              <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                {[
                  { id: "all", label: "Բոլորը" },
                  { id: "active", label: "Ակտիվ" },
                  { id: "draft", label: `Սևագրեր (${draftCars.length})` },
                  { id: "moderation", label: "Մոդերացիայի մեջ" },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setAdStatusFilter(sub.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      adStatusFilter === sub.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"
                    }`}
                  >
        {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Կաբինետի ներդիր 2. Դիտումներ և վիճակագրություն */}
        {viewMode === "my" && dashboardTab === "stats" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Հայտարարությունների դիտումներ և վիճակագրություն
              </h2>
              <span className="text-xs font-bold text-slate-500">
                Ընդամենը՝ {filteredCars.length} հայտարարություն
              </span>
            </div>

            {filteredCars.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Դուք դեռ չունեք հրապարակված հայտարարություններ։
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-bold">Մեքենա</th>
                      <th className="py-3 px-4 font-bold">Գին</th>
                      <th className="py-3 px-4 font-bold">Դիտումներ</th>
                      <th className="py-3 px-4 font-bold">Կարգավիճակ</th>
                      <th className="py-3 px-4 font-bold">TOP մնացորդ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCars.map((car) => {
                      const isTop =
                        car.top_until && new Date(car.top_until).getTime() > Date.now();
                      const daysLeft = isTop
                        ? Math.max(
                            1,
                            Math.ceil(
                              (new Date(car.top_until!).getTime() - Date.now()) /
                                (1000 * 60 * 60 * 24)
                            )
                          )
                        : 0;

                      return (
                        <tr key={car.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {car.make} {car.model} ({car.year})
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">
                            ${Number(car.price || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs">
                            👁 {car.clicks_count || 0}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs">
                              Ակտիվ
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {isTop ? (
                              <span className="inline-flex px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-xs">
                                TOP • մնացել է {daysLeft} օր
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">Սովորական</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Կաբինետի ներդիր 3. Ծառայություններ / TOP քանակ */}
        {viewMode === "my" && dashboardTab === "services" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Ակտիվ ծառայություններ և TOP փաթեթներ
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Վերահսկեք ձեր TOP հայտարարությունների ժամկետները և երկարացրեք դրանք
                </p>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-extrabold">
                Ակտիվ TOP՝{" "}
                {
                  filteredCars.filter(
                    (c) => c.top_until && new Date(c.top_until).getTime() > Date.now()
                  ).length
                }{" "}
                հատ
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {filteredCars.map((car) => {
                const isTop =
                  car.top_until && new Date(car.top_until).getTime() > Date.now();
                const daysLeft = isTop
                  ? Math.max(
                      1,
                      Math.ceil(
                        (new Date(car.top_until!).getTime() - Date.now()) /
                          (1000 * 60 * 60 * 24)
                      )
                    )
                  : 0;

                return (
                  <div
                    key={car.id}
                    className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                      isTop
                        ? "border-amber-300 bg-amber-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-slate-900">
                        {car.make} {car.model} ({car.year})
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {isTop
                          ? `TOP կարգավիճակ • մնացել է ${daysLeft} օր`
                          : "TOP ծառայությունը ակտիվ չէ"}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedCar(car)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 ${
                        isTop
                          ? "bg-amber-500 hover:bg-amber-600 text-white"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      }`}
                    >
                      {isTop ? "Երկարացնել TOP" : "Դարձնել TOP"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Կաբինետի ներդիր 4. Կարգավորումներ */}
        {viewMode === "my" && dashboardTab === "settings" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 mb-6">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">
              Հաշվի կարգավորումներ
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Ձեր կոնտակտային տվյալները, որոնք ավտոմատ կցվում են հայտարարություններին
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Էլ. փոստ / Օգտատեր
                </label>
                <input
                  type="text"
                  disabled
                  value={user?.email || "Գրանցված օգտատեր"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Անուն / Սրահի անվանում
                </label>
                <input
                  type="text"
                  defaultValue={user?.user_metadata?.full_name || ""}
                  placeholder="Օր.՝ Արամ Սարգսյան"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Հիմնական հեռախոսահամար
                </label>
                <input
                  type="tel"
                  defaultValue={user?.user_metadata?.phone || ""}
                  placeholder="+374 XX XXXXXX"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Գտնվելու վայր
                </label>
                <input
                  type="text"
                  defaultValue="Երևան, Հայաստան"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Սևագրեր (Drafts) և Մոդերացիա ենթաֆիլտրեր */}
        {viewMode === "my" && dashboardTab === "ads" && adStatusFilter === "draft" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
            <h3 className="text-base font-extrabold text-slate-900 mb-2">
              Պահպանված սևագրեր ({draftCars.length})
            </h3>
            {draftCars.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-500">
                Դուք դեռ չունեք կիսատ թողնված սևագրեր։ Նոր հայտարարություն ավելացնելիս կարող եք պահպանել այն որպես սևագիր։
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {draftCars.map((draft, idx) => (
                 <div
  key={draft.id || idx}
  className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
>
  <div className="flex items-center gap-3 min-w-0">
    <img
      src={
        Array.isArray(draft.images) && draft.images.length > 0
          ? draft.images[0]
          : DEFAULT_CAR_IMAGE
      }
      alt={draft.make || "Անանուն մեքենա"}
      className="w-20 h-14 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
    />
    <div className="min-w-0">
      <div className="font-bold text-sm text-slate-900 truncate">
        {draft.make || "Անանուն մեքենա"} {draft.model || ""} {draft.year || ""}
      </div>
      <div className="text-xs text-slate-500">Սևագիր • Չհրապարակված</div>
    </div>
  </div>

  <div className="flex items-center gap-2 shrink-0">
    <button
      type="button"
      onClick={async () => {
        const ok = window.confirm("Ջնջե՞լ այս սևագիրը։");
        if (!ok) return;

        const { error } = await supabase
          .from("drafts")
          .delete()
          .eq("id", draft.id);

        if (error) {
          console.error("Error deleting draft:", error);
          alert("Սևագիրը ջնջելու սխալ");
          return;
        }

        setDraftCars((prev) => prev.filter((d) => d.id !== draft.id));
        if (activeDraftId === draft.id) {
          setActiveDraftId(null);
        }
      }}
      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 text-xs font-bold cursor-pointer"
    >
      Ջնջել
    </button>

    <button
      type="button"
      onClick={() => {
        setVehicleType(draft.vehicle_type === "motorcycle" ? "motorcycle" : "car");
setMake(draft.make || "");
setModel(draft.model || "");
setYear(draft.year ? Number(draft.year) : new Date().getFullYear());
setPrice(draft.price || "");
setCurrency(draft.currency === "֏" ? "֏" : "$");
setMileage(draft.mileage || "");
setMileageUnit(draft.mileage_unit === "մղոն" ? "մղոն" : "կմ");
setFuel(draft.fuel || "Բենզին");
setEngineVolume(draft.engine_volume || "2.0");
setColor(draft.color || "Սև");
setInteriorColor(draft.interior_color || "Սև");
setHeadlights(draft.headlights || "LED");
setWheels(draft.wheels || "R17");
setExchange(Boolean(draft.exchange));
setTransmission(draft.transmission || "Ավտոմատ");
setBodyType(draft.body_type || "Սեդան");
setSteering(draft.steering || "Ձախ");
setGasEquipment(draft.gas_equipment || "Չկա");
setDrivetrain(draft.drivetrain || "Առջևի");
setCustomsCleared(draft.customs_cleared !== false);
setLocation(draft.location || "Երևան");
setVin(draft.vin || "");
setDescription(draft.description || "");
setExistingImages(draft.images || []);
setImageFiles([]);

// Լրացուցիչ հարմարությունների (features) վերականգնում
const rawFeatures = draft.features ?? [];
const parsedFeatures = Array.isArray(rawFeatures)
  ? rawFeatures
  : typeof rawFeatures === "string"
    ? (() => {
        try {
          const parsed = JSON.parse(rawFeatures);
          return Array.isArray(parsed) ? parsed : rawFeatures.split(",").map((s) => s.trim()).filter(Boolean);
        } catch {
          return rawFeatures.split(",").map((s) => s.trim()).filter(Boolean);
        }
      })()
    : [];
setFeatures(parsedFeatures);

setActiveDraftId(draft.id);
setEditingCar(null);
setIsFormModalOpen(true);
      }}
      className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer"
    >
      Շարունակել
    </button>
  </div>
</div>
                ))}
              </div>
            )}
          </div>
        )}

        {viewMode === "my" && dashboardTab === "ads" && adStatusFilter === "moderation" && filteredCars.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6 text-center">
            <p className="text-sm font-bold text-slate-800">
              Մոդերացիայի սպասող հայտարարություններ չկան
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ձեր բոլոր հրապարակված հայտարարությունները ստուգված են և ակտիվ են։
            </p>
          </div>
        )}

          {loading ? (
            <div className="text-center py-20 text-slate-500">
              {t.loadingCars}
            </div>
          ) : filteredCars.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center">
              <p className="text-slate-600 font-medium text-base sm:text-lg mb-4">
                {t.noCarsFound}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                {viewMode === "all" && hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
                  >
                    {t.clearFilters}
                  </button>
                )}
                <button
                  onClick={handleOpenAddModal}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
                >
                  {t.addBtn}
                </button>
              </div>
            </div>
          ) : (
              <>
              {aiSuggestion && (
  <div className="mb-4 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-sm flex items-center justify-between gap-3">
    <span>🤖 <strong>AI խորհրդատու.</strong> {aiSuggestion}</span>
    <button
      type="button"
      onClick={() => { setAiSuggestion(""); setAiMatchedIds(null); }}
      className="text-xs text-blue-600 hover:underline shrink-0"
    >
      Փակել
    </button>
  </div>
)}
               {/* Առանձին դաշտ միայն TOP հայտարարությունների համար */}
{(() => {
  const topCarsList = filteredCars.filter(
    (c) => c.top_until && new Date(c.top_until).getTime() > Date.now()
  );
  if (
    topCarsList.length === 0 ||
    (viewMode === "my" &&
      dashboardTab === "ads" &&
      (adStatusFilter === "draft" || adStatusFilter === "moderation"))
  ) {
    return null;
  }

  const perPage = 5;
  const totalPages = Math.ceil(topCarsList.length / perPage);
  const safePage = totalPages > 0 ? topSlideIndex % totalPages : 0;

  let visibleTopCars = topCarsList;
  if (topCarsList.length > perPage) {
    const start = safePage * perPage;
    visibleTopCars = topCarsList.slice(start, start + perPage);
    if (visibleTopCars.length < perPage) {
      visibleTopCars = [
        ...visibleTopCars,
        ...topCarsList.slice(0, perPage - visibleTopCars.length),
      ];
    }
  }

  return (
    <div
      className="mb-5 bg-amber-50/80 border border-amber-200 rounded-2xl p-2.5 sm:p-3.5 touch-pan-y"
      onMouseEnter={() => setIsTopHovered(true)}
      onMouseLeave={() => setIsTopHovered(false)}
      onTouchStart={(e) => {
  setIsTopHovered(true);
  topTouchStartX.current = e.touches[0]?.clientX ?? null;
}}
onTouchEnd={(e) => {
  const startX = topTouchStartX.current;
  const endX = e.changedTouches[0]?.clientX ?? null;
  topTouchStartX.current = null;
  setIsTopHovered(false);
  if (startX === null || endX === null || totalPages <= 1) return;
  const diff = startX - endX;
  if (Math.abs(diff) < 40) return;
  setTopSlideIndex((prev) =>
    diff > 0 ? (prev + 1) % totalPages : (prev - 1 + totalPages) % totalPages
  );
}}
    >
      <div className="flex items-center justify-between mb-2.5 gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-900">
          🔥 TOP հայտարարություններ
          <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
            {topCarsList.length}
          </span>
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setTopSlideIndex((prev) => (prev - 1 + totalPages) % totalPages)
              }
              className="w-7 h-7 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100"
              aria-label="Նախորդ TOP"
            >
              ‹
            </button>
            <div className="flex items-center gap-1 px-1">
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setTopSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === safePage
                      ? "w-5 bg-amber-500"
                      : "w-2 bg-amber-300 hover:bg-amber-400"
                  }`}
                  aria-label={`Էջ ${idx + 1}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTopSlideIndex((prev) => (prev + 1) % totalPages)}
              className="w-7 h-7 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100"
              aria-label="Հաջորդ TOP"
            >
              ›
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
        {visibleTopCars.map((car, idx) => {
          const imgs = getCarImages(car);
          return (
            <div
              key={`top-${safePage}-${idx}-${car.id}`}
              onClick={() => handleOpenCarDetails(car)}
              className="group bg-white rounded-xl border border-amber-300/80 overflow-hidden cursor-pointer [&:nth-child(5)]:hidden lg:[&:nth-child(5)]:block"
            >
              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={imgs[0] || "/placeholder-car.jpg"}
                  alt={`${car.make} ${car.model}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <span className="absolute top-1.5 left-1.5 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                  TOP
                </span>
              </div>
              <div className="p-2">
                <p className="text-slate-900 font-extrabold text-xs sm:text-sm">
                  ${car.price.toLocaleString()}
                </p>
                <p className="text-[11px] sm:text-xs font-medium text-slate-800 truncate">
                  {car.make} {car.model}, {car.year} թ.
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
})()}

                {/* Հիմնական բոլոր հայտարարությունների ցուցակ */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
              {filteredCars
                  .filter((c) => !(c.top_until && new Date(c.top_until).getTime() > Date.now()))
                  .map((car, index) => {
                const isOwner = user && car.user_id === user.id;
                const isFav = Boolean(user) && favoriteIds.includes(car.id);
                const carImgs = getCarImages(car);
                const currentSlide = cardImageIndexes[car.id] || 0;
                const sellerCount = getSellerCarsCount(car);
                const sellerName = getSellerDisplayName(car);
                const isMoto = car.vehicle_type === "motorcycle";
                const sellerType = car.user_id
              ? userProfiles[car.user_id]?.account_type
              : undefined;
            const isTop = car.top_until
              ? new Date(car.top_until).getTime() > Date.now()
              : false;
            const isVipSeller = sellerType === "vip";
            const isDealerSeller = sellerType === "dealer";

            const cardThemeClass = isTop
              ? "rounded-xl overflow-hidden transition flex flex-col border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-yellow-50/70 to-amber-100/40 shadow-md shadow-amber-200/50"
              : isDealerSeller
              ? "rounded-xl overflow-hidden transition flex flex-col border-2 border-sky-400 bg-gradient-to-br from-sky-50 via-blue-50/70 to-sky-100/40 shadow-md shadow-sky-200/50"
              : isVipSeller
              ? "rounded-xl overflow-hidden transition flex flex-col border-2 border-purple-400 bg-gradient-to-br from-purple-50 via-violet-50/70 to-purple-100/40 shadow-md shadow-purple-200/50"
              : "rounded-xl overflow-hidden transition flex flex-col border border-slate-200 bg-white shadow-sm hover:shadow-md";

            return (
              <React.Fragment key={car.id}>
                <div className={cardThemeClass}>
                      <div
          onClick={() => handleOpenCarDetails(car)}
          className="relative aspect-[4/3] bg-slate-200 cursor-pointer group select-none overflow-hidden"
        >
          <img
            src={carImgs[currentSlide] || carImgs[0]}
            alt={`${car.make} ${car.model}`}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />

          {isTop && (
            <span className="absolute top-2 left-2 z-10 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow">
              🔥 TOP
            </span>
          )}

          <button
            type="button"
            onClick={(e) => toggleFavorite(e, car.id)}
            className={`absolute top-2 right-2 z-10 w-7 h-7 rounded-full flex items-center justify-center shadow transition ${
              isFav
                ? "bg-rose-500 text-white"
                : "bg-white/85 hover:bg-white text-slate-700"
            }`}
          >
            ♥
          </button>

          {carImgs.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => handleCardSlide(e, car.id, carImgs.length, "prev")}
                className="hidden sm:flex absolute left-1.5 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/75 text-white w-6 h-6 rounded-full items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => handleCardSlide(e, car.id, carImgs.length, "next")}
                className="hidden sm:flex absolute right-1.5 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/75 text-white w-6 h-6 rounded-full items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition"
              >
                ›
              </button>
              <span className="absolute bottom-1.5 right-1.5 bg-black/65 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                {currentSlide + 1}/{carImgs.length}
              </span>
            </>
          )}

          <div className="absolute bottom-1.5 left-1.5 flex flex-wrap gap-1 z-10">
            {car.customs_cleared === false && (
              <span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                {t.notCustomsCleared}
              </span>
            )}
            {car.exchange && (
              <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                {t.exchangeBadge || "Փոխանակում"}
              </span>
            )}
            {(car.condition === "damaged" ||
        car.listing_type === "damaged_for_parts") && (
        <span className="bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
          Վթարված
        </span>
      )}
      {car.listing_type === "parts" && (
        <span className="bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
          Պահեստամաս{car.oem_code ? ` · ${car.oem_code}` : ""}
        </span>
      )}
    </div>
          </div>
        </div>

        {/* Կոմպակտ List.am ոճի ինֆո բլոկ */}
        <div className="p-2 sm:p-2.5 flex flex-col justify-between flex-1">
          <div onClick={() => handleOpenCarDetails(car)} className="cursor-pointer">
            {/* Գին + VIN */}
            <div className="flex items-center justify-between gap-1">
              <p className="text-slate-900 font-extrabold text-sm sm:text-base leading-tight">
                ${car.price.toLocaleString()}
              </p>
              {car.vin && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                  VIN ✓
                </span>
              )}
              {car.listing_type === "parts" && (car.oem_code || car.sku) && (
  <p className="text-[10px] font-medium text-indigo-700 truncate">
    {car.oem_code ? `OEM: ${car.oem_code}` : `SKU: ${car.sku}`}
  </p>
)}
            </div>

            {/* Մակնիշ, մոդել, տարի */}
            <h3 className="font-medium text-xs sm:text-[13px] text-slate-800 hover:text-blue-600 line-clamp-1 mt-0.5">
              {car.make} {car.model}, {car.year} թ.
            </h3>

            {/* 1 տող մանր տվյալներ */}
            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
              {[
             car.mileage
  ? `${Number(car.mileage).toLocaleString()} ${
      ["mi", "mile", "մղոն"].includes(String(car.mileage_unit || "").toLowerCase())
        ? "mile"
        : "km"
    }`
  : null,
                car.fuel || null,
                car.engine_volume ? `${car.engine_volume}` : null,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          </div>

          {/* Քաղաք + Վաճառողի պիտակ */}
          <div className="flex items-center justify-between gap-1 mt-1.5 pt-1 border-t border-slate-100 text-[10px] sm:text-[11px] text-slate-400">
            <span className="truncate">{car.location}</span>
            <button
              type="button"
              onClick={(e) => handleOpenSellerPage(e, car)}
              className="truncate max-w-[95px] text-blue-600 hover:underline font-medium text-right"
            >
              {sellerName} ({sellerCount})
            </button>
          </div>

          {/* Տիրոջ կոճակներ (TOP, Խմբագրել, Ջնջել) */}
          {isOwner && (
            <div className="grid grid-cols-3 gap-1 pt-1.5 mt-1.5 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleTopButtonClick(car)}
                className={`font-medium py-1 rounded text-[10px] transition cursor-pointer ${
                  isTop
                    ? "bg-orange-500 text-white hover:bg-orange-600"
                    : "bg-orange-50 hover:bg-orange-100 text-orange-700"
                }`}
              >
                {isTop ? "🔥 TOP ✓" : "🔥 TOP"}
              </button>
              <button
                type="button"
                onClick={() => handleOpenEditModal(car)}
                className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-medium py-1 rounded text-[10px] transition cursor-pointer"
              >
                {t.editBtn}
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCar(car.id)}
                className="bg-red-50 hover:bg-red-100 text-red-600 font-medium py-1 rounded text-[10px] transition cursor-pointer"
              >
                {t.deleteBtn}
              </button>
            </div>
          )}
        </div>

                   {index === 4 && (
  <div className="col-span-full hidden xl:block">
    {renderHorizontalAdSlot(feedAdsList, "feed")}
  </div>
)}

{index === 5 && (
  <div className="col-span-full xl:hidden">
    {renderHorizontalAdSlot(feedAdsList, "feed")}
    {mobileSideAdsList.length > 0 && (
      <div className="mt-4">
        {renderHorizontalAdSlot(mobileSideAdsList, "left_2")}
      </div>
    )}
  </div>
)}
                  </React.Fragment>
                );
              })}
              </div>
            </>
          )}
         </main>
          </div>
        </div>

          {/* Աջ սյունակ՝ վերևում մեծ ԱՄՆ պատվերի/հաշվիչի վահանակ, տակը՝ աջ գովազդներ */}
          {viewMode !== "my" && (
          <aside className="w-full xl:w-64 2xl:w-72 shrink-0 flex flex-col gap-4 xl:sticky xl:top-20">
            {/* ԱՄՆ աճուրդի 8-սլայդանոց կարուսել */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-3.5 text-white shadow-md">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold tracking-wide">
                  US ԱՃՈՒՐԴԻՑ ՈՒՂԻՂ
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/15 text-[10px] font-bold">
                  BuySellCars
                </span>
              </div>

              <h3 className="text-sm 2xl:text-base font-extrabold leading-snug">
                Պատվիրեք մեքենա ԱՄՆ-ից
              </h3>
              <p className="text-[11px] text-amber-300 font-bold mb-2">
                BuySellCars-ի օգնությամբ
              </p>

              <ul className="space-y-1 text-[11px] text-blue-50 mb-2.5">
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-300 font-bold">✓</span>
                  <span>Մասնակցություն Copart / IAAI</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-300 font-bold">✓</span>
                  <span>Մեքենայի պատմության ստուգում</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-300 font-bold">✓</span>
                  <span>Անվտանգ տեղափոխում մինչև ՀՀ</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-amber-300 font-bold">✓</span>
                  <span>Մաքսազերծման աջակցություն</span>
                </li>
              </ul>

              {/* Սլայդերի նկարների հատված (8 նկար) */}
              <div className="relative rounded-xl overflow-hidden border border-white/20 h-40 bg-slate-900 mb-2.5">
                <img
                  src={usaPromoSlides[usaSlideIndex]?.image}
                  alt={usaPromoSlides[usaSlideIndex]?.label}
                  className="w-full h-full object-cover transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                {/* Ձախ սլաք */}
                <button
                  type="button"
                  onClick={() =>
                    setUsaSlideIndex((prev) => (prev - 1 + usaPromoSlides.length) % usaPromoSlides.length)
                  }
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center text-xs cursor-pointer"
                  aria-label="Previous slide"
                >
                  ‹
                </button>

                {/* Աջ սլաք */}
                <button
                  type="button"
                  onClick={() =>
                    setUsaSlideIndex((prev) => (prev + 1) % usaPromoSlides.length)
                  }
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center text-xs cursor-pointer"
                  aria-label="Next slide"
                >
                  ›
                </button>

                {/* Ներքևի տեքստը և 8 կետիկները */}
                <div className="absolute bottom-1.5 left-2 right-2 flex items-end justify-between gap-1.5">
                  <span className="text-[10px] font-bold text-white leading-tight line-clamp-2">
                    {usaPromoSlides[usaSlideIndex]?.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0 pb-0.5">
                    {usaPromoSlides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setUsaSlideIndex(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === usaSlideIndex ? "w-3 bg-amber-400" : "w-1.5 bg-white/50"
                        }`}
                        aria-label={`Slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* WhatsApp և Պատվիրել հիմա կոճակներ */}
              <div className="grid grid-cols-2 gap-1.5">
                <a
                  href={getUsaOrderWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold transition shadow-sm"
                >
                  <span>WhatsApp</span>
                </a>
                <a
                  href="tel:+37400000000"
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-white hover:bg-blue-50 text-blue-900 text-[11px] font-bold transition shadow-sm"
                >
                  <span>📞 Պատվիրել</span>
                </a>
              </div>
            </div>

            {renderSideAdSlot(activeRightAd1, "right_1")}
            {renderSideAdSlot(activeRightAd2, "right_2")}
          </aside>
        )}
      </div>
      {/* Կայքի ստորին հատված՝ Կապ մեզ հետ (Footer) */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-12 w-full">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base">
                  BS
                </div>
                <span className="text-xl font-bold tracking-tight text-white">
                  BuySell<span className="text-blue-500">Cars</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
                {t.footerDesc}
              </p>
            </div>

            <div>
              <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
                {t.footerSections}
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeller(null);
                      setViewMode("all");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="hover:text-white transition cursor-pointer"
                  >
                    {t.footerAllListings}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleOpenAddModal}
                    className="hover:text-white transition cursor-pointer"
                  >
                    {t.footerAddListing}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleOpenFavoritesTab}
                    className="hover:text-white transition cursor-pointer"
                  >
                    {t.footerFavorites}
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
                {t.footerContact}
              </h4>
              <p className="text-xs text-slate-400 mb-3">
                {t.footerContactSub}
              </p>
              <div className="space-y-2.5 text-xs sm:text-sm">
                <a
                  href={`tel:${ADMIN_PHONE}`}
                  className="flex items-center gap-2.5 text-white hover:text-blue-400 font-medium transition"
                >
                  <span className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-base">
                    📞
                  </span>
                  <span>{ADMIN_PHONE_DISPLAY}</span>
                </a>

                <a
                  href={getAdminWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-emerald-400 hover:text-emerald-300 font-medium transition"
                >
                  <span className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center text-base">
                    💬
                  </span>
                  <span>
                    {t.footerWhatsapp} ({ADMIN_PHONE_DISPLAY})
                  </span>
                </a>

                <a
                  href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
                    "BuySellCars"
                  )}`}
                  className="flex items-center gap-2.5 text-blue-400 hover:text-blue-300 font-medium transition"
                >
                  <span className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-base">
                    ✉️
                  </span>
                  <span>{ADMIN_EMAIL}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>{t.footerRights}</p>
            <p>BuySellCars Armenia</p>
          </div>
        </div>
      </footer>

      {/* Կայքի Ներքին Չատի / Նամակագրության Պատուհան */}
      {isChatModalOpen && user && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-2 sm:p-4"
          onClick={() => setIsChatModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full h-[82vh] max-h-[650px] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <span className="text-lg">💬</span>
                <h3 className="font-bold text-base sm:text-lg">
                  {t.messagesBtn}
                </h3>
              </div>
              <button
                onClick={() => setIsChatModalOpen(false)}
                className="text-slate-300 hover:text-white font-bold text-lg cursor-pointer px-2"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div
                className={`${
                  activeThreadObj ? "hidden sm:flex" : "flex"
                } w-full sm:w-72 border-r border-slate-200 flex-col bg-slate-50 overflow-y-auto`}
              >
                {conversationThreads.length === 0 && !draftThread ? (
                  <div className="p-6 text-center text-xs text-slate-500 my-auto">
                    Դուք դեռ չունեք նամակներ։
                  </div>
                ) : (
                  <>
                    {draftThread &&
                      !conversationThreads.some(
                        (t) =>
                          t.key ===
                          `${draftThread.carId}_${draftThread.otherUserId}`
                      ) && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveThreadKey(
                              `${draftThread.carId}_${draftThread.otherUserId}`
                            )
                          }
                          className="p-3 text-left border-b border-slate-200 bg-blue-50 flex items-center gap-2.5 cursor-pointer"
                        >
                          <img
                            src={draftThread.carImage}
                            alt=""
                            className="w-11 h-11 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-xs text-slate-900 truncate">
                              {draftThread.otherUserName}
                            </p>
                            <p className="text-[11px] text-blue-600 truncate">
                              {draftThread.carTitle}
                            </p>
                          </div>
                        </button>
                      )}
{conversationThreads.map((thread) => {
                      const isSelected = activeThreadKey === thread.key;
                      return (
                        <button
                          key={thread.key}
                          type="button"
                          onClick={() => {
                            setActiveThreadKey(thread.key);
                            markThreadAsRead(thread.key);
                          }}
                          className={`p-3 text-left border-b border-slate-200 flex items-center gap-2.5 transition cursor-pointer ${
                            isSelected ? "bg-blue-50" : "hover:bg-white"
                          }`}
                        >
                          <img
                            src={thread.carImage}
                            alt=""
                            className="w-11 h-11 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <p className="font-bold text-xs text-slate-900 truncate">
                                {thread.otherUserName}
                              </p>
                              {thread.unreadCount > 0 && (
                                <span className="bg-rose-600 text-white text-[10px] font-bold px-1.5 rounded-full">
                                  {thread.unreadCount}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-blue-600 truncate">
                              {thread.carTitle}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {thread.lastMessage}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>

              <div
                className={`${
                  activeThreadObj ? "flex" : "hidden sm:flex"
                } flex-1 flex-col bg-white`}
              >
                {activeThreadObj ? (
                  <>
                    <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveThreadKey(null);
                            setDraftThread(null);
                          }}
                          className="sm:hidden text-blue-600 font-bold text-sm px-1.5 cursor-pointer"
                        >
                          ←
                        </button>
                        <img
                          src={activeThreadObj.carImage}
                          alt=""
                          className="w-9 h-9 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                            {activeThreadObj.otherUserName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {activeThreadObj.carTitle}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 p-4 overflow-y-auto space-y-2.5 bg-slate-50/60">
                      {activeThreadMessages.map((msg) => {
                        const isMine = msg.sender_id === user.id;
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${
                              isMine ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm shadow-sm ${
                                isMine
                                  ? "bg-blue-600 text-white rounded-br-sm"
                                  : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">
                                {msg.content}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={chatBottomRef} />
                    </div>

                    <form
                      onSubmit={handleSendMessage}
                      className="p-3 border-t border-slate-200 bg-white flex gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Գրեք հաղորդագրություն..."
                        value={newMessageText}
                        onChange={(e) => setNewMessageText(e.target.value)}
                        className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        disabled={sendingMessage || !newMessageText.trim()}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold px-4 py-2 rounded-xl text-sm transition cursor-pointer"
                      >
                        →
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="my-auto text-center text-xs text-slate-400 p-6">
                    Ընտրեք նամակագրությունը ձախ կողմից
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

            {/* Ադմինի Գովազդների կառավարման պատուհան */}
{isAdsModalOpen && isAdmin && (
  <div
    className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
    onClick={() => setIsAdsModalOpen(false)}
  >
    <div
      className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sticky top-0 bg-white z-20 flex justify-between items-center pb-3 mb-4 border-b border-slate-100">
        <h3 className="text-xl font-bold text-slate-900">
          📢 {t.adsBtn}
        </h3>
        <button
          type="button"
          onClick={() => setIsAdsModalOpen(false)}
          className="text-slate-500 hover:text-slate-900 font-bold text-lg px-2 py-0.5 rounded-lg hover:bg-slate-100"
        >
          ✕
        </button>
      </div>

            <form
              onSubmit={handleCreateAd}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-sm mb-5"
            >
              {editingAdId && (
                <div className="flex items-center justify-between bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5 rounded-lg text-xs font-semibold">
                  <span>✎ Խմբագրվում է գովազդ #{editingAdId}</span>
                  <button type="button" onClick={resetAdForm} className="underline cursor-pointer">Չեղարկել</button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Անվանում *
                  </label>
                  <input
                    type="text"
                    required
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Տեղադրություն
                  </label>
                 <select
  value={adPlacement}
  onChange={(e) => setAdPlacement(e.target.value as AdPlacement)}
  className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
>
  <option value="top">Վերև (Top)</option>
  <option value="left_1">Ձախ 1 (Left 1)</option>
  <option value="left_2">Ձախ 2 (Left 2)</option>
  <option value="right_1">Աջ 1 (Right 1)</option>
  <option value="right_2">Աջ 2 (Right 2)</option>
  <option value="feed">Հոսքում (Feed)</option>
</select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                 <label className="block text-xs font-medium text-slate-700 mb-1">
  Հեռախոս (+374 / +7 / +1...)
</label>
<input
  type="tel"
  inputMode="tel"
  maxLength={18}
  placeholder="+374 XX XXXXXX"
  value={adPhone}
  onChange={(e) => setAdPhone(e.target.value.replace(/[^\d+]/g, ""))}
  className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
/>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Հղման հասցե
                  </label>
                  <input
                    type="text"
                    value={adLink}
                    onChange={(e) => setAdLink(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ենթավերնագիր
                  </label>
                  <input
                    type="text"
                    value={adSubtitle}
                    onChange={(e) => setAdSubtitle(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Ժամկետ (օրերի քանակ)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="0"
                      placeholder="Անժամկետ"
                      value={adDurationDays}
                      onChange={(e) => setAdDurationDays(e.target.value)}
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                    {[7, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setAdDurationDays(String(d))}
                        className={`px-2 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${adDurationDays === String(d) ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600 border-slate-300"}`}
                      >
                        {d}օր
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Նկարներ (ընտրեք մի քանի հատ և դասավորեք հերթականությամբ)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const picked = Array.from(e.target.files || []);
                    if (picked.length > 0) {
                      setAdImageFiles((prev) => [...prev, ...picked]);
                    }
                  }}
                  className="w-full border border-slate-300 bg-white rounded-lg px-2 py-1.5 text-xs"
                />

                {(adExistingUrls.length > 0 || adImageFiles.length > 0) && (
                  <div className="mt-2.5 space-y-1.5">
                    {adExistingUrls.map((url, idx) => (
                      <div key={url + idx} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg p-1.5 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-blue-600 w-4">{idx + 1}.</span>
                          <img src={url} alt="" className="w-10 h-10 object-cover rounded" />
                          <span className="text-slate-500 truncate">Նկար #{idx + 1}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const copy = [...adExistingUrls];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              setAdExistingUrls(copy);
                            }}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 rounded cursor-pointer"
                          >↑</button>
                          <button
                            type="button"
                            disabled={idx === adExistingUrls.length - 1}
                            onClick={() => {
                              const copy = [...adExistingUrls];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              setAdExistingUrls(copy);
                            }}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 rounded cursor-pointer"
                          >↓</button>
                          <button
                            type="button"
                            onClick={() => setAdExistingUrls(adExistingUrls.filter((_, i) => i !== idx))}
                            className="px-1.5 py-0.5 bg-red-50 text-red-600 hover:bg-red-100 rounded cursor-pointer"
                          >✕</button>
                        </div>
                      </div>
                    ))}

                    {adImageFiles.map((file, idx) => (
                      <div key={file.name + idx} className="flex items-center justify-between gap-2 bg-blue-50/50 border border-blue-200 rounded-lg p-1.5 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-blue-600 w-4">{adExistingUrls.length + idx + 1}.</span>
                          <span className="text-slate-700 truncate">{file.name}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const copy = [...adImageFiles];
                              [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                              setAdImageFiles(copy);
                            }}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-30 rounded border border-slate-200 cursor-pointer"
                          >↑</button>
                          <button
                            type="button"
                            disabled={idx === adImageFiles.length - 1}
                            onClick={() => {
                              const copy = [...adImageFiles];
                              [copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]];
                              setAdImageFiles(copy);
                            }}
                            className="px-1.5 py-0.5 bg-white hover:bg-slate-100 disabled:opacity-30 rounded border border-slate-200 cursor-pointer"
                          >↓</button>
                          <button
                            type="button"
                            onClick={() => setAdImageFiles(adImageFiles.filter((_, i) => i !== idx))}
                            className="px-1.5 py-0.5 bg-red-50 text-red-600 hover:bg-red-100 rounded cursor-pointer"
                          >✕</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={adSaving}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
              >
                {adSaving ? "Պահպանվում է..." : editingAdId ? "✓ Պահպանել փոփոխությունները" : "+ Պահպանել գովազդը"}
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {ads.map((ad) => {
                const imgs = getAdImages(ad);
                const expired = isAdExpired(ad);
                const daysLeft = ad.expires_at
                  ? Math.ceil((new Date(ad.expires_at).getTime() - Date.now()) / 86400000)
                  : null;
                return (
                <div
                  key={ad.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate">
                      [{ad.placement}] {ad.title}
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap gap-2 mt-0.5">
                      <span>{imgs.length} նկար</span>
                      {daysLeft !== null && (
                        <span className={expired ? "text-red-600 font-semibold" : "text-amber-600 font-medium"}>
                          {expired ? "Ժամկետանց" : `⏳ ${daysLeft} օր`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEditAd(ad)}
                      title="Խմբագրել"
                      className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-2 py-1 rounded-lg font-medium cursor-pointer"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAdStatus(ad)}
                      className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                        ad.is_active && !expired
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {expired ? "ԺԱՄԿԵՏԱՆՑ" : ad.is_active ? "ՄԻԱՑՎԱԾ" : "ԱՆՋԱՏՎԱԾ"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAd(ad.id)}
                      className="bg-red-50 hover:bg-red-100 text-red-600 px-2 py-1 rounded-lg font-medium cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Մեքենայի / Մոտոցիկլի մանրամասների պատուհան */}
      {selectedCar && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-2 sm:p-4"
          onClick={() => setSelectedCar(null)}
        >
          <div
            className="relative bg-white rounded-2xl max-w-4xl w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col md:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Միշտ տեսանելի փակելու X կոճակ */}
            <div className="sticky top-3 z-30 h-0 flex justify-end px-3 pointer-events-none md:order-2">
              <button
                type="button"
                onClick={() => setSelectedCar(null)}
                aria-label="Փակել"
                className="pointer-events-auto bg-white/95 hover:bg-slate-100 text-slate-900 border border-slate-200 w-9 h-9 rounded-full font-bold flex items-center justify-center cursor-pointer shadow-lg transition"
              >
                ✕
              </button>
            </div>

            {/* Ձախ կողմ՝ քառակուսի նկար և փոքր նկարներ */}
            <div className="w-full md:w-[46%] shrink-0 bg-slate-100 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-200">
              <div
              className="relative w-full aspect-square max-h-[42vh] md:max-h-none select-none touch-pan-y"
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null || selectedCarImages.length <= 1) return;
                const diff = touchStartX - e.changedTouches[0].clientX;
                if (Math.abs(diff) > 40) {
                  if (diff > 0) {
                    setActiveImageIndex((prev) =>
                      prev === selectedCarImages.length - 1 ? 0 : prev + 1
                    );
                  } else {
                    setActiveImageIndex((prev) =>
                      prev === 0 ? selectedCarImages.length - 1 : prev - 1
                    );
                  }
                }
                setTouchStartX(null);
              }}
            >
                <img
                  src={selectedCarImages[activeImageIndex] || selectedCarImages[0]}
                  alt={`${selectedCar.make} ${selectedCar.model}`}
                  onClick={() => {
                    setIsZoomed(false);
                    setIsLightboxOpen(true);
                  }}
                  className="w-full h-full object-cover cursor-zoom-in"
                />

                <button
                  type="button"
                  onClick={(e) => toggleFavorite(e, selectedCar.id)}
                  className={`absolute top-3 left-3 w-9 h-9 rounded-full flex items-center justify-center shadow transition cursor-pointer text-base z-10 ${
                    Boolean(user) && favoriteIds.includes(selectedCar.id)
                      ? "bg-rose-500 text-white"
                      : "bg-white/90 hover:bg-white text-slate-700 hover:text-rose-500"
                  }`}
                >
                  ♥
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsZoomed(false);
                    setIsLightboxOpen(true);
                  }}
                  className="absolute bottom-3 left-3 bg-black/70 hover:bg-black/90 text-white text-xs font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer shadow z-10 transition"
                >
                  <span>🔍 Խոշորացնել</span>
                </button>

                {selectedCarImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIndex((prev) =>
                          prev === 0 ? selectedCarImages.length - 1 : prev - 1
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/65 hover:bg-black/90 text-white w-9 h-9 rounded-full flex items-center justify-center font-bold text-xl cursor-pointer shadow-lg z-10"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImageIndex((prev) =>
                          prev === selectedCarImages.length - 1 ? 0 : prev + 1
                        )
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/65 hover:bg-black/90 text-white w-9 h-9 rounded-full flex items-center justify-center font-bold text-xl cursor-pointer shadow-lg z-10"
                    >
                      ›
                    </button>
                    <span className="absolute bottom-3 right-3 bg-black/75 text-white text-xs px-2.5 py-1 rounded-full z-10">
                      {activeImageIndex + 1} / {selectedCarImages.length}
                    </span>
                  </>
                )}
              </div>

              {selectedCarImages.length > 1 && (
                <div className="flex gap-2 p-3 bg-slate-100 overflow-x-auto">
                  {selectedCarImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-14 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                        activeImageIndex === idx
                          ? "border-blue-600 scale-105"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Աջ կողմ՝ տեքստ և բնութագրեր */}
            <div className="flex-1 p-4 sm:p-6 md:pr-12 md:overflow-y-auto">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-2xl font-bold text-slate-900">
                      {selectedCar.make} {selectedCar.model}
                    </h3>
                    {selectedCar.exchange && (
                      <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                        🔄 {t.exchangeBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-500">
                    {selectedCar.year} • {selectedCar.location}
                  </p>
                </div>
                <span className="text-2xl font-extrabold text-blue-600">
                  ${selectedCar.price.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {selectedCar.seller_avatar ? (
                    <img
                      src={selectedCar.seller_avatar}
                      alt=""
                      className="w-10 h-10 rounded-full object-cover border border-blue-300 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
                      {getInitials(getSellerDisplayName(selectedCar))}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {getSellerDisplayName(selectedCar)}
                      </p>
                      {selectedCar.user_id &&
                        userProfiles[selectedCar.user_id]?.account_type ===
                          "dealer" && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold shrink-0">
                            ✓ Դիլեր
                          </span>
                        )}
                      {selectedCar.user_id &&
                        userProfiles[selectedCar.user_id]?.account_type ===
                          "vip" && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                            ⭐ VIP
                          </span>
                        )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {selectedCar.phone} • {selectedCar.location}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleOpenSellerPage(e, selectedCar)}
                  className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-2 rounded-lg transition cursor-pointer whitespace-nowrap shadow-sm shrink-0"
                >
                  ({getSellerCarsCount(selectedCar)}) →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl text-sm mb-4">
                <div>
  <span className="text-slate-400 block text-xs">
    {t.mileageLabel}
  </span>
  <span className="font-semibold">
  {selectedCar.mileage && Number(selectedCar.mileage) > 0
    ? `${Number(selectedCar.mileage).toLocaleString()} ${
        ["mi", "mile", "մղոն"].includes(String(selectedCar.mileage_unit || "").toLowerCase())
          ? "mile"
          : "km"
      }`
    : "Նշված չէ"}
</span>
</div>

{user?.id && selectedCar.user_id === user.id && (
  <div>
    <span className="text-slate-400 block text-xs">
      👁 Դիտումներ
    </span>
    <span className="font-semibold">
      {(selectedCar.clicks_count ?? 0).toLocaleString()}
    </span>
  </div>
)}
                <div>
                  <span className="text-slate-400 block text-xs">
                    {t.engineVolumeLabel}
                  </span>
                  <span className="font-semibold">
                    {selectedCar.fuel}
                    {selectedCar.engine_volume
                      ? ` • ${selectedCar.engine_volume}`
                      : ""}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">
                    Փոխանցման տուփ
                  </span>
                  <span className="font-semibold">
                    {selectedCar.transmission}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">
                    Թափք / {t.steeringLabel}
                  </span>
                  <span className="font-semibold">
                    {selectedCar.body_type || "Սեդան"}
                    {selectedCar.vehicle_type !== "motorcycle"
                      ? ` • ${selectedCar.steering || "Ձախ"}`
                      : ""}
                  </span>
                </div>
                {selectedCar.color && (
                  <div>
                    <span className="text-slate-400 block text-xs">
                      {t.colorLabel}
                    </span>
                    <span className="font-semibold">{selectedCar.color}</span>
                  </div>
                )}
                {selectedCar.interior_color && (
                  <div>
                    <span className="text-slate-400 block text-xs">
                      Սրահի գույն
                    </span>
                    <span className="font-semibold">
                      {selectedCar.interior_color}
                    </span>
                  </div>
                )}
                {selectedCar.drivetrain && (
                <div>
                  <span className="text-slate-400 block text-xs">Քարշակ</span>
                  <span className="font-semibold">{selectedCar.drivetrain}</span>
                </div>
              )}
              {selectedCar.gas_equipment && selectedCar.gas_equipment !== "Չկա" && (
                <div>
                  <span className="text-slate-400 block text-xs">Գազի սարքավորումներ</span>
                  <span className="font-semibold">{selectedCar.gas_equipment}</span>
                </div>
              )}
                {selectedCar.headlights && (
                  <div>
                    <span className="text-slate-400 block text-xs">
                      Լուսարձակներ
                    </span>
                    <span className="font-semibold">
                      {selectedCar.headlights}
                    </span>
                  </div>
                )}
                {selectedCar.wheels && (
                  <div>
                    <span className="text-slate-400 block text-xs">
                      Անվահեծեր
                    </span>
                    <span className="font-semibold">{selectedCar.wheels}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400 block text-xs">
                    {t.customsLabel}
                  </span>
                  <span className="font-semibold">
                    {selectedCar.customs_cleared === false ? "Ոչ" : "Այո"}
                  </span>
                </div>
                {selectedCar.vin && (() => {
                  const cleanVin = selectedCar.vin
                    .replace(/[^A-Za-z0-9]/g, "")
                    .toUpperCase();
                  return (
                    <div className="col-span-2 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 mt-1.5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                          ✓ VIN առկա է
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              cleanVin || selectedCar.vin || ""
                            );
                            alert(
                              "VIN կոդը պատճենվեց՝ " +
                                (cleanVin || selectedCar.vin)
                            );
                          }}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded-md cursor-pointer transition"
                        >
                          📋 Պատճենել
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900 tracking-wider select-all">
                          {cleanVin || selectedCar.vin}
                        </span>

                        <a
                          href={`https://bid.cars/en/search/archived/results?search-type=typing&query=${encodeURIComponent(
                  cleanVin || selectedCar.vin.trim()
                )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-xs transition"
                        >
                          🔍 Ստուգել BidCars-ում
                        </a>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {selectedCar.description && (
                <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                  {selectedCar.description}
                </p>
              )}

              <div className="space-y-2">
                <div
                  className={`grid gap-2 ${
                    !user || selectedCar.user_id !== user.id
                      ? "grid-cols-1 sm:grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  <a
                    href={`tel:${selectedCar.phone}`}
                    className="text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-3 rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5"
                  >
                    <span>📞</span>
                    <span>{selectedCar.phone}</span>
                  </a>

                  {(!user || selectedCar.user_id !== user.id) && (
                    <button
                      type="button"
                      onClick={() => handleOpenChatWithSeller(selectedCar)}
                      className="bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 px-3 rounded-xl text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>💬</span>
                      <span>{t.messagesBtn}</span>
                    </button>
                  )}
                </div>

                {(!user || selectedCar.user_id !== user.id) &&
                  (selectedCar.has_whatsapp || selectedCar.has_viber) && (
                    <div
                      className={`grid gap-2 ${
                        selectedCar.has_whatsapp && selectedCar.has_viber
                          ? "grid-cols-2"
                          : "grid-cols-1"
                      }`}
                    >
                      {selectedCar.has_whatsapp && (
                        <a
                          href={getWhatsAppUrl(selectedCar.phone, selectedCar)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-3 rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5"
                        >
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {selectedCar.has_viber && (
                        <a
                          href={getViberUrl(selectedCar.phone)}
                          className="text-center bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-3 rounded-xl text-xs sm:text-sm transition flex items-center justify-center gap-1.5"
                        >
                          <span>Viber</span>
                        </a>
                      )}
                    </div>
                  )}

                {user && selectedCar.user_id === user.id && (
                  <button
                    type="button"
                    onClick={() => {
                      const carToEdit = selectedCar;
                      setSelectedCar(null);
                      handleOpenEditModal(carToEdit);
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
                  >
                    {t.editBtn}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ամբողջ էկրանով Zoom Lightbox */}
      {selectedCar && isLightboxOpen && (
        <div
          className="fixed inset-0 bg-black/95 z-[60] flex flex-col justify-between select-none"
          onClick={() => {
            setIsLightboxOpen(false);
            setIsZoomed(false);
          }}
          onTouchStart={(e) => {
            if (!isZoomed) setTouchStartX(e.touches[0].clientX);
          }}
          onTouchEnd={(e) => {
            if (isZoomed || touchStartX === null || selectedCarImages.length <= 1) return;
            const diff = touchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 40) {
              if (diff > 0) {
                setActiveImageIndex((prev) =>
                  prev === selectedCarImages.length - 1 ? 0 : prev + 1
                );
              } else {
                setActiveImageIndex((prev) =>
                  prev === 0 ? selectedCarImages.length - 1 : prev - 1
                );
              }
            }
            setTouchStartX(null);
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 text-white bg-black/50 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs sm:text-sm font-medium">
              {selectedCar.make} {selectedCar.model} •{" "}
              <span className="text-slate-300">
                {activeImageIndex + 1} / {selectedCarImages.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setZoomOrigin({ x: 50, y: 50 });
                  setIsZoomed((prev) => !prev);
                }}
                className="bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                {isZoomed ? "🔍−" : "🔍+ 2.2x"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLightboxOpen(false);
                  setIsZoomed(false);
                }}
                className="bg-white/15 hover:bg-red-600 text-white w-9 h-9 rounded-lg font-bold flex items-center justify-center transition cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center overflow-hidden p-2 sm:p-6">
            <img
              src={selectedCarImages[activeImageIndex] || selectedCarImages[0]}
              alt={`${selectedCar.make} ${selectedCar.model}`}
              onClick={handleLightboxImageClick}
              onMouseMove={handleLightboxMouseMove}
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                transform: isZoomed ? "scale(2.2)" : "scale(1)",
              }}
              className={`max-h-[82vh] max-w-[94vw] object-contain transition-transform duration-150 ${
                isZoomed ? "cursor-zoom-out" : "cursor-zoom-in"
              }`}
            />

            {selectedCarImages.length > 1 && !isZoomed && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex((prev) =>
                      prev === 0 ? selectedCarImages.length - 1 : prev - 1
                    );
                  }}
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/30 text-white w-11 h-11 rounded-full flex items-center justify-center font-bold text-2xl cursor-pointer transition"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex((prev) =>
                      prev === selectedCarImages.length - 1 ? 0 : prev + 1
                    );
                  }}
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/30 text-white w-11 h-11 rounded-full flex items-center justify-center font-bold text-2xl cursor-pointer transition"
                >
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Պրոֆիլի կարգավորումների պատուհան */}
      {isProfileModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setIsProfileModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900">
                Պրոֆիլի կարգավորումներ
              </h3>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {profileError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg mb-4">
                {profileError}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-sm">
              <div className="flex items-center gap-4">
                {profileAvatarFile ? (
                  <img
                    src={URL.createObjectURL(profileAvatarFile)}
                    alt=""
                    className="w-16 h-16 rounded-full object-cover border border-slate-300"
                  />
                ) : profileAvatarUrl ? (
                  <img
                    src={profileAvatarUrl}
                    alt=""
                    className="w-16 h-16 rounded-full object-cover border border-slate-300"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center text-xl font-bold">
                    {getInitials(profileName || "V")}
                  </div>
                )}

                <div className="flex-1">
                  <label className="block font-medium text-slate-700 mb-1">
                    Ավատար
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setProfileAvatarFile(e.target.files?.[0] || null)
                    }
                    className="w-full text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Անուն *
                </label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Հեռախոս (+374XXXXXXXX) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={12}
                  pattern="^\+374[1-9]\d{7}$"
                  placeholder="+374 XX XXXXXX"
                  value={profilePhone}
                  onChange={(e) =>
                    setProfilePhone(formatArmenianPhoneInput(e.target.value))
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={profileHasWhatsapp}
                    onChange={(e) => setProfileHasWhatsapp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>WhatsApp</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={profileHasViber}
                    onChange={(e) => setProfileHasViber(e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                  <span>Viber</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
              >
                {profileSaving ? "Պահպանվում է..." : "Պահպանել"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Գրանցման / Մուտքի / Վերիֆիկացիայի պատուհան */}
      {isAuthModalOpen && (
        <div
        className="fixed inset-0 bg-black/60 z-50 flex items-start sm:items-center justify-center p-4 pt-6 sm:pt-4 overflow-y-auto"
          onClick={() => setIsAuthModalOpen(false)}
        >
          <div
          className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl my-8 max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900">
                {verificationSentTo
                  ? "Հաստատեք էլ. փոստը"
                  : authMode === "register"
                  ? "Գրանցում"
                  : t.loginBtn}
              </h3>
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>
           {verificationSentTo ? (
              <div className="text-center py-4 space-y-4">
                <p className="text-sm text-slate-700">
                  Հաստատման հղումն ուղարկվել է{" "}
                  <strong>{verificationSentTo}</strong> հասցեին
                </p>
                {authError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg">
                    {authError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendingEmail}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
                >
                  {resendingEmail ? "Ուղարկվում է..." : "Կրկին ուղարկել նամակը"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVerificationSentTo("");
                    setAuthMode("register");
                    setAuthError("");
                  }}
                  className="w-full text-sm text-slate-600 hover:text-blue-600 underline pt-1"
                >
                  Սխալ էլ. հասցե՞ — փոխել և նորից գրանցվել
                </button>
              </div>
            ) : (
              <>
                {authReasonMessage && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold p-3 rounded-xl mb-3">
                    {authReasonMessage}
                  </div>
                )}

                {authError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg mb-4">
                    {authError}
                  </div>
                )}

               <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-base sm:text-sm">
                  {authMode === "register" ? (
                    <>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Անուն *
                        </label>
                        <input
                          type="text"
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Ավատար
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setAuthAvatarFile(e.target.files?.[0] || null)
                          }
                          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Էլ. փոստ *
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="example@mail.com"
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
  <label className="block font-medium text-slate-700 mb-1">
    Հեռախոս (+374 / +7 / +1...) *
  </label>
  <input
    type="tel"
    inputMode="tel"
    required
    maxLength={18}
    placeholder="+374 / +7 ..."
    value={authPhone}
    onChange={(e) => setAuthPhone(e.target.value.replace(/[^\d+]/g, ""))}
    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
  />
</div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex gap-4">
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-800">
                          <input
                            type="checkbox"
                            checked={authHasWhatsapp}
                            onChange={(e) =>
                              setAuthHasWhatsapp(e.target.checked)
                            }
                            className="w-4 h-4 accent-emerald-600 rounded"
                          />
                          <span>WhatsApp</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-800">
                          <input
                            type="checkbox"
                            checked={authHasViber}
                            onChange={(e) => setAuthHasViber(e.target.checked)}
                            className="w-4 h-4 accent-purple-600 rounded"
                          />
                          <span>Viber</span>
                        </label>
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Էլ. փոստ կամ հեռախոս *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="example@mail.com / +374 XX XXXXXX"
                        value={authLoginIdentifier}
                        onChange={(e) => setAuthLoginIdentifier(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Գաղտնաբառ *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer mt-2"
                  >
                    {authLoading
                      ? "Կատարվում է..."
                      : authMode === "register"
                      ? "Գրանցվել"
                      : t.loginBtn}
                  </button>
                </form>

                <div className="mt-4 text-center text-xs text-slate-600">
                  {authMode === "register" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError("");
                      }}
                      className="text-blue-600 font-semibold hover:underline cursor-pointer"
                    >
                      {t.loginBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setAuthError("");
                        setAuthPhone("+");
                      }}
                      className="text-blue-600 font-semibold hover:underline cursor-pointer"
                    >
                      Գրանցվել
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Նոր հայտարարության կամ Խմբագրման պատուհան (Ավտո + Մոտոցիկլ + Ազատ մուտքագրում) */}
      {isFormModalOpen && (
        <div
      className="fixed inset-0 z-50 bg-black/60 overflow-y-auto p-4 sm:p-6 flex justify-center items-start"
      onClick={() => setIsFormModalOpen(false)}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl my-auto relative"
        onClick={(e) => {
          e.stopPropagation();
          setShowMakeDropdown(false);
          setShowModelDropdown(false);
        }}
      >
           <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
          <h3 className="text-xl font-bold text-slate-900">
            {editingCar ? t.editBtn : t.addBtn}
          </h3>
          <button
            type="button"
            onClick={() => setIsFormModalOpen(false)}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-bold text-lg cursor-pointer transition"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

           <form ref={carFormRef} onSubmit={handleSaveCar} className="space-y-3.5 text-sm">
              {/* Տրանսպորտի տեսակի ընտրություն՝ Ավտոմեքենա թե Մոտոցիկլ */}
             <div>
                <label className="block font-medium text-slate-700 mb-1.5">
                  {t.vehicleTypeLabel} *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
  <button
    type="button"
    onClick={() => {
      setVehicleType("car");
      setMake("");
      setModel("");
      setBodyType("Սեդան");
    }}
    className={`py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
      vehicleType === "car"
        ? "border-blue-600 bg-blue-50 text-blue-700"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    <span>🚗</span>
    <span>{t.vehicleCar}</span>
  </button>

  <button
    type="button"
    onClick={() => {
      setVehicleType("car");
      setMake("");
      setModel("");
      setBodyType("Սեդան");
    }}
    className="py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 border-sky-200 bg-sky-50/60 text-sky-800 hover:border-sky-400 transition cursor-pointer flex items-center justify-center gap-1"
  >
    <span>🇺🇸</span>
    <span>ԱՄՆ-ից</span>
  </button>

  <button
    type="button"
    onClick={() => {
      setVehicleType("motorcycle");
      setMake("");
      setModel("");
      setBodyType("Սպորտբայկ");
    }}
    className={`py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
      vehicleType === "motorcycle"
        ? "border-amber-500 bg-amber-50 text-amber-800"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    <span>🏍️</span>
    <span>{t.vehicleMoto}</span>
  </button>

  <button
    type="button"
    onClick={() => {
      setVehicleType("truck");
      setMake("");
      setModel("");
      setBodyType("Բեռնատար");
    }}
    className={`py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
      vehicleType === "truck"
        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    <span>🚛</span>
    <span>Բեռնատար</span>
  </button>

  <button
    type="button"
    onClick={() => {
      setVehicleType("bus");
      setMake("");
      setModel("");
      setBodyType("Ավտոբուս");
    }}
    className={`py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
      vehicleType === "bus"
        ? "border-purple-600 bg-purple-50 text-purple-800"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    <span>🚌</span>
    <span>Ավտոբուս</span>
  </button>

  <button
    type="button"
    onClick={() => {
      setVehicleType("damaged");
      setMake("");
      setModel("");
      setBodyType("Վթարված");
    }}
    className={`py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
      vehicleType === "damaged"
        ? "border-rose-600 bg-rose-50 text-rose-800"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    <span>⚠️</span>
    <span>Վթարված՝</span>
  </button>

  <button
    type="button"
    onClick={() => {
      setVehicleType("parts");
      setMake("");
      setModel("");
      setBodyType("Պահեստամաս");
    }}
    className={`py-2.5 px-2.5 rounded-xl font-bold text-xs border-2 transition cursor-pointer flex items-center justify-center gap-1 ${
      vehicleType === "parts"
        ? "border-indigo-600 bg-indigo-50 text-indigo-800"
        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    <span>🔧</span>
    <span>Պահեստամասեր</span>
  </button>
</div>

              {/* Մակնիշ և Մոդել (և՛ ընտրվող ցանկով, և՛ ազատ մուտքագրմամբ) */}
             <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="block font-medium text-slate-700 mb-1">
                    {t.makeLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                  placeholder={
  vehicleType === "motorcycle"
    ? "Yamaha, Honda..."
    : vehicleType === "truck"
    ? "Mercedes-Benz, MAN, Volvo, Kamaz..."
    : vehicleType === "bus"
    ? "Mercedes-Benz, Higer, Hyundai, GAZ..."
    : "Toyota, BYD..."
}
                    value={make}
                    onFocus={() => {
                      setShowMakeDropdown(true);
                      setShowModelDropdown(false);
                    }}
                    onChange={(e) => {
                      setMake(e.target.value);
                      setShowMakeDropdown(true);
                    }}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                  {showMakeDropdown && filteredMakeSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-50">
                      {filteredMakeSuggestions.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setMake(m);
                            setModel("");
                            setShowMakeDropdown(false);
                            setShowModelDropdown(true);
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="block font-medium text-slate-700 mb-1">
                    {t.modelLabel} *
                  </label>
   <input
                  type="text"
                  required
                  autoComplete="off"
                  placeholder={
                    vehicleType === "motorcycle"
                      ? "R1, CBR600..."
                      : vehicleType === "truck"
                      ? "Actros, TGX, FH, 65115..."
                      : vehicleType === "bus"
                      ? "Sprinter, County, Gazelle..."
                      : "Camry, Song Plus..."
                  }
                    value={model}
                    onFocus={() => {
                      if (filteredModelSuggestions.length > 0) {
                        setShowModelDropdown(true);
                        setShowMakeDropdown(false);
                      }
                    }}
                    onChange={(e) => {
                      setModel(e.target.value);
                      setShowModelDropdown(true);
                    }}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                  {showModelDropdown && filteredModelSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-50">
                      {filteredModelSuggestions.map((mod) => (
                        <button
                          key={mod}
                          type="button"
                          onClick={() => {
                            setModel(mod);
                            setShowModelDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                        >
                          {mod}
                        </button>
                      ))}
                    </div>
                  )}
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Տարի *
                  </label>
                  <select
                    required
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 bg-white"
                  >
                    {Array.from({ length: 65 }, (_, i) => 2027 - i).map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Գին *
                  </label>
                  <div className="flex">
                    <input
                      type="number"
                      required
                      placeholder={currency === "$" ? "Օրինակ՝ 15000" : "Օրինակ՝ 6000000"}
                      value={price}
                     onChange={(e) => {
  const val = e.target.value;
  setPrice(val);
  if (Number(val) >= 500000 && currency === "$") {
    setCurrency("֏");
  }
}}
                      className="w-full border border-slate-300 rounded-l-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as "$" | "֏")}
                      className="border border-l-0 border-slate-300 rounded-r-lg px-2.5 py-2 bg-slate-50 font-semibold text-slate-700"
                    >
                      <option value="$">$</option>
                      <option value="֏">֏</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Վազք (կմ / մղոն ընտրությամբ), Շարժիչի ծավալ, Գույն */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Վազք
                  </label>
                  <div className="flex">
                    <input
                      type="number"
                      placeholder="Օրինակ՝ 85000"
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                      className="w-full border border-slate-300 rounded-l-lg px-2.5 py-2 focus:outline-none focus:border-blue-500"
                    />
                    <select
                      value={mileageUnit}
                      onChange={(e) =>
                        setMileageUnit(e.target.value === "մղոն" ? "մղոն" : "կմ")
                      }
                      className="border border-l-0 border-slate-300 rounded-r-lg px-2 py-2 bg-slate-50 text-xs font-medium focus:outline-none focus:border-blue-500"
                    >
                      <option value="կմ">կմ</option>
                      <option value="մղոն">մղոն</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {t.engineVolumeLabel}
                  </label>
                  <select
                    value={engineVolume}
                    onChange={(e) => setEngineVolume(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="">Ընտրել...</option>
                    {vehicleType === "motorcycle" ? (
                      <>
                        <option value="50 cc">50 cc</option>
                        <option value="125 cc">125 cc</option>
                        <option value="150 cc">150 cc</option>
                        <option value="250 cc">250 cc</option>
                        <option value="300 cc">300 cc</option>
                        <option value="400 cc">400 cc</option>
                        <option value="500 cc">500 cc</option>
                        <option value="600 cc">600 cc</option>
                        <option value="650 cc">650 cc</option>
                        <option value="750 cc">750 cc</option>
                        <option value="800 cc">800 cc</option>
                        <option value="900 cc">900 cc</option>
                        <option value="1000 cc">1000 cc</option>
                        <option value="1200 cc">1200 cc</option>
                        <option value="1300+ cc">1300+ cc</option>
                      </>
                    ) : (
                      <>
                        <option value="Էլեկտրական">Էլեկտրական (EV)</option>
                        {[
  "0.8", "1.0", "1.1", "1.2", "1.3", "1.4", "1.5", "1.6",
  "1.7", "1.8", "1.9", "2.0", "2.1", "2.2", "2.3", "2.4",
  "2.5", "2.6", "2.7", "2.8", "2.9", "3.0", "3.1", "3.2",
  "3.3", "3.4", "3.5", "3.6", "3.7", "3.8", "3.9", "4.0",
  "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8",
  "4.9", "5.0", "5.2", "5.3", "5.4", "5.5", "5.6", "5.7",
  "5.8", "6.0", "6.2", "6.3", "6.4", "6.5", "6.6", "6.7",
  "6.8", "7.0", "8.0", "9.0", "10.0", "11.0", "12.0", "13.0", "14.0", "15.0+"
].map((vol) => (
                          <option key={vol} value={vol}>
                            {vol} լ
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                <div className="relative">
                  <label className="block font-medium text-slate-700 mb-1">
                    {t.colorLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowColorDropdown((p) => !p);
                      setShowInteriorColorDropdown(false);
                    }}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white flex items-center justify-between text-left"
                  >
                    <span className="flex items-center gap-2 truncate">
                      {color && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                          style={{ background: COLOR_HEX_MAP[color] || "#CBD5E1" }}
                        />
                      )}
                      <span>{color || "Ընտրել..."}</span>
                    </span>
                    <span className="text-slate-400 text-xs">▼</span>
                  </button>
                  {showColorDropdown && (
                    <div className="absolute z-30 mt-1 w-full max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1">
                      {[
                        "Սև", "Սպիտակ", "Արծաթագույն", "Մոխրագույն", "Կապույտ",
                        "Երկնագույն", "Կարմիր", "Բորդո", "Կանաչ", "Շագանակագույն",
                        "Բեժ", "Ոսկեգույն", "Դեղին", "Նարնջագույն", "Մանուշակագույն",
                      ].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setColor(c);
                            setShowColorDropdown(false);
                          }}
                          className="w-full px-3 py-1.5 text-left text-xs hover:bg-blue-50 flex items-center gap-2"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                            style={{ background: COLOR_HEX_MAP[c] }}
                          />
                          <span>{c}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Վառելիք
                  </label>
                  <select
                    value={fuel}
                    onChange={(e) => setFuel(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Ընտրել...</option>
                    <option value="Բենզին">Բենզին</option>
                    <option value="Գազ">Գազ</option>
                    <option value="Դիզել">Դիզել</option>
                    <option value="Էլեկտրական">Էլեկտրական</option>
                    <option value="Հիբրիդ">Հիբրիդ</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Գազի սարքավորումներ
                  </label>
                  <select
                    value={gasEquipment}
                    onChange={(e) => setGasEquipment(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Չկա">Չկա</option>
                    <option value="Հեղուկ գազ">Հեղուկ գազ</option>
                    <option value="Օդ գազ">Օդ գազ</option>
                  </select>
                </div>

                {vehicleType !== "motorcycle" && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Քարշակ
                    </label>
                    <select
                      value={drivetrain}
                      onChange={(e) => setDrivetrain(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                    >
                      <option value="Առջևի">Առջևի</option>
                      <option value="Հետևի">Հետևի</option>
                      <option value="Լիաքարշ">Լիաքարշ</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Փոխանցման տուփ
                  </label>
                  <select
                    value={transmission}
                    onChange={(e) => setTransmission(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="">Ընտրել...</option>
                    <option value="Ավտոմատ">Ավտոմատ / Automatic</option>
                    <option value="Մեխանիկական">Մեխանիկական / Manual</option>
                    <option value="Վարիատոր">Վարիատոր / CVT</option>
                   <option value="Ռոբոտ">Ռոբոտ / DCT</option>
              </select>
            </div>

            {/* Թափք, Ղեկ, Մաքսազերծված */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Թափք
              </label>
                  <select
                    value={bodyType}
                    onChange={(e) => setBodyType(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                  >
                    <option value="">Ընտրել...</option>
                   {vehicleType === "motorcycle" ? (
                      <>
                        <option value="Սպորտբայկ">Սպորտբայկ / Sport</option>
                        <option value="Կրուիզեր">Կրուիզեր / Cruiser</option>
                        <option value="Սթրիթ / Նեյքեդ">Սթրիթ / Naked</option>
                        <option value="Էնդուրո / Կրոս">Էնդուրո / Enduro</option>
                        <option value="Սկուտեր / Մոպեդ">Սկուտեր / Scooter</option>
                        <option value="Տուրիստական">Տուրիստական / Touring</option>
                        <option value="Կվադրոցիկլ">Կվադրոցիկլ / ATV</option>
                      </>
                    ) : vehicleType === "truck" ? (
                      <>
                        <option value="Բեռնատար">Բեռնատար / Truck</option>
                        <option value="Ինքնաթափ">Ինքնաթափ / Dump Truck</option>
                        <option value="Քարշակ">Քարշակ / Tractor Unit</option>
                        <option value="Ֆուրգոն / Բորտային">Ֆուրգոն / Բորտային</option>
                        <option value="Սառնարան">Սառնարան / Refrigerator</option>
                        <option value="Էվակուատոր">Էվակուատոր / Tow Truck</option>
                        <option value="Հատուկ տեխնիկա">Հատուկ տեխնիկա</option>
                      </>
                    ) : vehicleType === "bus" ? (
                      <>
                        <option value="Ավտոբուս">Ավտոբուս / Bus</option>
                        <option value="Միկրոավտոբուս">Միկրոավտոբուս / Minibus</option>
                        <option value="Տուրիստական ավտոբուս">Տուրիստական ավտոբուս</option>
                        <option value="Քաղաքային ավտոբուս">Քաղաքային ավտոբուս</option>
                      </>
                    ) : (
                      <>
                        <option value="Սեդան">Սեդան</option>
                        <option value="Ամենագնաց">Ամենագնաց / SUV</option>
                        <option value="Քրոսովեր">Քրոսովեր</option>
                        <option value="Հեթչբեք">Հեթչբեք</option>
                        <option value="Կուպե">Կուպե</option>
                        <option value="Ունիվերսալ">Ունիվերսալ</option>
                        <option value="Մինիվեն">Մինիվեն</option>
                        <option value="Պիկապ">Պիկապ</option>
                        <option value="Ֆուրգոն">Ֆուրգոն</option>
                        <option value="Կաբրիոլետ">Կաբրիոլետ</option>
                      </>
                    )}
                  </select>
                </div>

                {vehicleType !== "motorcycle" && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      {t.steeringLabel}
                    </label>
                    <select
                      value={steering}
                      onChange={(e) => setSteering(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                    >
                      <option value="Ձախ">{t.leftSteering}</option>
                      <option value="Աջ">{t.rightSteering}</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {t.customsLabel}
                  </label>
                  <select
                    value={customsCleared ? "yes" : "no"}
                    onChange={(e) =>
                      setCustomsCleared(e.target.value === "yes")
                    }
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                  >
                    <option value="yes">Այո</option>
                    <option value="no">Ոչ</option>
                  </select>
                </div>
              
                 <div className="relative">
                  <label className="block font-medium text-slate-700 mb-1">
                    Սրահի գույն
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowInteriorColorDropdown((p) => !p);
                      setShowColorDropdown(false);
                    }}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white flex items-center justify-between text-left"
                  >
                    <span className="flex items-center gap-2 truncate">
                      {interiorColor && (
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                          style={{ background: COLOR_HEX_MAP[interiorColor] || "#CBD5E1" }}
                        />
                      )}
                      <span>{interiorColor || "Ընտրել..."}</span>
                    </span>
                    <span className="text-slate-400 text-xs">▼</span>
                  </button>
                  {showInteriorColorDropdown && (
                    <div className="absolute z-30 mt-1 w-full max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1">
                      {["Սև", "Բեժ", "Մոխրագույն", "Շագանակագույն", "Կարմիր", "Սպիտակ", "Համակցված"].map(
                        (ic) => (
                          <button
                            key={ic}
                            type="button"
                            onClick={() => {
                              setInteriorColor(ic);
                              setShowInteriorColorDropdown(false);
                            }}
                            className="w-full px-3 py-1.5 text-left text-xs hover:bg-blue-50 flex items-center gap-2"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                              style={{ background: COLOR_HEX_MAP[ic] }}
                            />
                            <span>{ic}</span>
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Լուսարձակներ
                    </label>
                    <select
                      value={headlights}
                      onChange={(e) => setHeadlights(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                    >
                      <option value="">Ընտրել...</option>
                      <option value="LED">LED</option>
                      <option value="Լազերային">Լազերային / Laser</option>
                      <option value="Քսենոն">Քսենոն / Xenon</option>
                      <option value="Բի-Քսենոն">Բի-Քսենոն</option>
                      <option value="Հալոգեն">Հալոգեն</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Անվահեծեր
                    </label>
                    <select
                      value={wheels}
                      onChange={(e) => setWheels(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                    >
                      <option value="">Ընտրել...</option>
                      {["R13", "R14", "R15", "R16", "R17", "R18", "R19", "R20", "R21", "R22", "R23"].map(
                        (r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        )
                      )}
                    </select>
            </div>

            {/* Տեղադրություն, VIN, Հեռախոս */}
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Գտնվելու վայրը
                  </label>
                  <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Ընտրել...</option>
                <option value="Երևան">Երևան</option>

                <optgroup label="Արագածոտնի մարզ">
                  <option value="Աշտարակ">Աշտարակ</option>
                  <option value="Ապարան">Ապարան</option>
                  <option value="Թալին">Թալին</option>
                </optgroup>

                <optgroup label="Արարատի մարզ">
                  <option value="Արտաշատ">Արտաշատ</option>
                  <option value="Մասիս">Մասիս</option>
                  <option value="Արարատ">Արարատ</option>
                  <option value="Վեդի">Վեդի</option>
                </optgroup>

                <optgroup label="Արմավիրի մարզ">
                  <option value="Արմավիր">Արմավիր</option>
                  <option value="Վաղարշապատ (Էջմիածին)">Վաղարշապատ (Էջմիածին)</option>
                  <option value="Մեծամոր">Մեծամոր</option>
                </optgroup>

                <optgroup label="Գեղարքունիքի մարզ">
                  <option value="Գավառ">Գավառ</option>
                  <option value="Սևան">Սևան</option>
                  <option value="Մարտունի">Մարտունի</option>
                  <option value="Վարդենիս">Վարդենիս</option>
                  <option value="Ճամբարակ">Ճամբարակ</option>
                </optgroup>

                <optgroup label="Լոռու մարզ">
                  <option value="Վանաձոր">Վանաձոր</option>
                  <option value="Սպիտակ">Սպիտակ</option>
                  <option value="Ստեփանավան">Ստեփանավան</option>
                  <option value="Ալավերդի">Ալավերդի</option>
                  <option value="Տաշիր">Տաշիր</option>
                  <option value="Ախթալա">Ախթալա</option>
                  <option value="Թումանյան">Թումանյան</option>
                  <option value="Շամլուղ">Շամլուղ</option>
                </optgroup>

                <optgroup label="Կոտայքի մարզ">
                  <option value="Աբովյան">Աբովյան</option>
                  <option value="Հրազդան">Հրազդան</option>
                  <option value="Չարենցավան">Չարենցավան</option>
                  <option value="Եղվարդ">Եղվարդ</option>
                  <option value="Բյուրեղավան">Բյուրեղավան</option>
                  <option value="Նոր Հաճն">Նոր Հաճն</option>
                  <option value="Ծաղկաձոր">Ծաղկաձոր</option>
                </optgroup>

                <optgroup label="Շիրակի մարզ">
                  <option value="Գյումրի">Գյումրի</option>
                  <option value="Արթիկ">Արթիկ</option>
                  <option value="Մարալիկ">Մարալիկ</option>
                </optgroup>

                <optgroup label="Սյունիքի մարզ">
                  <option value="Կապան">Կապան</option>
                  <option value="Գորիս">Գորիս</option>
                  <option value="Սիսիան">Սիսիան</option>
                  <option value="Քաջարան">Քաջարան</option>
                  <option value="Մեղրի">Մեղրի</option>
                  <option value="Ագարակ">Ագարակ</option>
                  <option value="Դաստակերտ">Դաստակերտ</option>
                </optgroup>

                <optgroup label="Վայոց ձորի մարզ">
                  <option value="Եղեգնաձոր">Եղեգնաձոր</option>
                  <option value="Վայք">Վայք</option>
                  <option value="Ջերմուկ">Ջերմուկ</option>
                </optgroup>

                <optgroup label="Տավուշի մարզ">
                  <option value="Իջևան">Իջևան</option>
                  <option value="Դիլիջան">Դիլիջան</option>
                  <option value="Բերդ">Բերդ</option>
                  <option value="Նոյեմբերյան">Նոյեմբերյան</option>
                  <option value="Այրում">Այրում</option>
                </optgroup>

                <optgroup label="Այլ">
                  <option value="ԱՄՆ (ճանապարհին)">ԱՄՆ (ճանապարհին)</option>
                </optgroup>
              </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    VIN
                  </label>
                  <input
                    type="text"
                    maxLength={17}
                    placeholder="17 նիշ"
                    value={vin}
                    onChange={(e) => setVin(e.target.value.toUpperCase())}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 font-mono uppercase focus:outline-none focus:border-blue-500"
                  />
                  {vinStatus && (
                    <p className={`text-[11px] mt-1 font-medium ${vinLoading ? "text-blue-600" : "text-emerald-600"}`}>
                      {vinStatus}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Հեռախոս *
                  </label>
                  <input
                    type="tel"
                    required
                    readOnly={Boolean(user?.user_metadata?.phone)}
                    value={
                      user?.user_metadata?.phone
                        ? formatArmenianPhoneInput(user.user_metadata.phone)
                        : phone
                    }
                    onChange={(e) =>
                      setPhone(formatArmenianPhoneInput(e.target.value))
                    }
                    className="w-full border border-slate-300 bg-slate-100 text-slate-700 rounded-lg px-2.5 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Փոխանակում, WhatsApp, Viber */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={exchange}
                    onChange={(e) => setExchange(e.target.checked)}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>🔄 {t.exchangeLabel}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={hasWhatsapp}
                    onChange={(e) => setHasWhatsapp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>WhatsApp</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-800 font-medium">
                  <input
                    type="checkbox"
                    checked={hasViber}
                    onChange={(e) => setHasViber(e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                  <span>Viber</span>
                </label>
              </div>
{/* Լրացուցիչ հարմարություններ (Լյուկ, Կաշվեպատ սրահ և այլն) */}
{vehicleType !== "motorcycle" && (
  <div>
    <label className="block font-medium text-slate-700 mb-1.5">
      Լրացուցիչ հարմարություններ
    </label>
    <div className="flex flex-wrap gap-2">
      {(vehicleType === "truck"
                    ? [
                        "Ննջատեղ (Spalnik)",
                        "Ինքնավար ջեռուցիչ (Webasto)",
                        "Օդորակիչ",
                        "Կլիմատ-կոնտրոլ",
                        "Կրուիզ-կոնտրոլ",
                        "Տախոգրաֆ",
                        "Ռետարդեր / Ինտարդեր",
                        "Պնևմոկախոց",
                        "Հիդրավլիկ բորտ",
                        "ABS / EBS",
                        "Հետևի տեսադաշտի տեսախցիկ",
                        "Տաքացվող նստատեղեր",
                      ]
                    : vehicleType === "bus"
                    ? [
                        "Օդորակիչ",
                        "Կլիմատ-կոնտրոլ",
                        "Ինքնավար ջեռուցիչ (Webasto)",
                        "Ավտոմատ դռներ",
                        "Միկրոֆոն / Աուդիո համակարգ",
                        "Հեռուստացույց / Մոնիտոր",
                        "Wi-Fi",
                        "Ուղեբեռային բաժին",
                        "Տաքացվող նստատեղեր",
                        "Կրուիզ-կոնտրոլ",
                        "Հետևի տեսադաշտի տեսախցիկ",
                        "ABS / ESP",
                      ]
                    : [
                        "Լյուկ",
                        "Պանորամային տանիք",
                        "Կաշվեպատ սրահ",
                        "Կլիմատ-կոնտրոլ",
                        "Օդորակիչ",
                        "Տաքացվող նստատեղեր",
                        "Հետևի տեսադաշտի տեսախցիկ",
                        "Պարկտրոնիկ",
                        "Կրուիզ-կոնտրոլ",
                        "Անբանալի մուտք (Keyless)",
                        "Start/Stop համակարգ",
                        "Անվտանգության բարձիկներ",
                        "ABS / ESP",
                        "Լուսադիոդային (LED) լուսարձակներ",
                        "Ալյումինե սկավառակներ",
                      ]
                  ).map((feat) => {
        const isSelected = features.includes(feat);
        return (
          <button
            key={feat}
            type="button"
            onClick={() =>
              setFeatures((prev) =>
                isSelected ? prev.filter((f) => f !== feat) : [...prev, feat]
              )
            }
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              isSelected
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            {isSelected ? "✓ " : "+ "}
            {feat}
          </button>
        );
      })}
    </div>
  </div>
)}
              {/* Նկարներ՝ նախադիտումով, գլխավոր դարձնելու և ջնջելու հնարավորությամբ */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-medium text-slate-700">
                    Նկարներ ({existingImages.length + imageFiles.length})
                  </label>
                  {(existingImages.length > 0 || imageFiles.length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setExistingImages([]);
                        setImageFiles([]);
                      }}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Մաքրել բոլորը
                    </button>
                  )}
                </div>

                {/* Նախադիտման ցանց՝ թե՛ արդեն եղած, թե՛ նոր ընտրված նկարների համար */}
                {(existingImages.length > 0 || imageFiles.length > 0) && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-2.5">
                    {existingImages.map((imgUrl, idx) => (
                      <div
                        key={`existing-${idx}`}
                        className="relative aspect-square group rounded-lg overflow-hidden border border-slate-200"
                      >
                        <img
                          src={imgUrl}
                          alt=""
                          className={`w-full h-full object-cover border-2 ${
                            idx === 0 ? "border-blue-600" : "border-transparent"
                          }`}
                        />
                        {idx === 0 ? (
                          <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded font-medium">
                            {t.mainPhotoTag}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMakeExistingImageMain(idx)}
                            className="absolute bottom-1 left-1 bg-black/75 hover:bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded transition cursor-pointer"
                          >
                            {t.makeMainPhotoBtn}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExistingImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center shadow cursor-pointer"
                          title="Ջնջել նկարը"
                        >
                          ✕
                        </button>
                      </div>
                    ))}

                    {imageFiles.map((file, idx) => {
                      const isMain = existingImages.length === 0 && idx === 0;
                      const previewUrl = URL.createObjectURL(file);
                      return (
                        <div
                          key={`new-${file.name}-${idx}`}
                          className="relative aspect-square group rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
                        >
                          <img
                            src={previewUrl}
                            alt={file.name}
                            className={`w-full h-full object-cover border-2 ${
                              isMain ? "border-blue-600" : "border-transparent"
                            }`}
                          />
                          {isMain ? (
                            <span className="absolute bottom-1 left-1 bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded font-medium">
                              {t.mainPhotoTag}
                            </span>
                          ) : (
                            existingImages.length === 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setImageFiles((prev) => {
                                    const copy = [...prev];
                                    const [picked] = copy.splice(idx, 1);
                                    return [picked, ...copy];
                                  })
                                }
                                className="absolute bottom-1 left-1 bg-black/75 hover:bg-blue-600 text-white text-[10px] px-1.5 py-0.5 rounded transition cursor-pointer"
                              >
                                {t.makeMainPhotoBtn}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setImageFiles((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center shadow cursor-pointer"
                            title="Ջնջել նկարը"
                          >
                            ✕
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

 <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const picked = Array.from(e.target.files || []);
                if (picked.length > 0) {
                  setImageFiles((prev) => [...prev, ...picked]);
                }
                e.target.value = "";
              }}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center w-full py-3.5 px-4 border-2 border-dashed border-blue-400 hover:border-blue-600 bg-blue-50/60 hover:bg-blue-100/70 active:scale-[0.99] rounded-xl cursor-pointer transition"
            >
              <span className="text-xs sm:text-sm font-semibold text-blue-700">
                + Ավելացնել նկարներ
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5">
                Կարող եք ընտրել մի քանի նկար միասին կամ ավելացնել մաս-մաս
              </span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
                <label className="block font-medium text-slate-700">
                  Նկարագրություն *
                </label>
                <button
                  type="button"
                  onClick={handleGenerateDescription}
                  disabled={aiGenerating}
                  className="text-xs font-semibold px-3 py-1 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:opacity-90 disabled:opacity-50 transition flex items-center gap-1"
                >
                  {aiGenerating ? "⏳ Գրվում է..." : "🤖 Գրել AI-ով"}
                </button>
              </div>
            <textarea
              rows={3}
              required
              placeholder="Նկարագրեք մեքենայի վիճակը, առանձնահատկությունները..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
            />
          </div>
          <ListingExtraFieldsSection
        value={listingExtra}
        onChange={setListingExtra}
        vinValue={vin ?? ""}
        onVinChange={setVin ?? (() => {})}
      />

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="rounded-xl border border-amber-500/60 px-4 py-2 text-sm text-amber-300 hover:bg-amber-500/10"
        >
          Դիտում
        </button>
      </div>
<div className="flex flex-col sm:flex-row gap-2.5 pt-2">
  <button
  type="button"
  disabled={submitting}
  onClick={handleSaveDraft}
  className="w-full sm:w-1/2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 font-bold py-3 rounded-xl"
>
  {submitting ? "Պահպանվում է..." : "Պահպանել սևագիր"}
</button>
  <button
    type="submit"
    disabled={submitting}
    className="w-full sm:w-1/2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3 rounded-xl"
  >
    {submitting
      ? "Հրապարակվում է..."
      : editingCar
      ? "Պահպանել"
      : "Հրապարակել"}
        </button>
  </div>
  </div>
            </form>
          </div>
        </div>
      )}
        {previewOpen && (
        <ListingPreviewModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          onConfirmPublish={() => {
            setPreviewOpen(false);
            carFormRef.current?.requestSubmit();
          }}
          title={`${make ?? ""} ${model ?? ""} ${year ?? ""}`.trim()}
          priceText={`${price ?? ""} ${currency ?? ""}`.trim()}
          vin={vin ?? ""}
          photos={previewPhotos}
          extra={listingExtra}
        />
      )}
{isServicesModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
          onClick={() => setIsServicesModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Վերնագիր */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  ✨ Ծառայություններ և սակագներ
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Վաճառեք ավելի արագ՝ ակտիվացնելով առաջխաղացման փաթեթները դրամապանակից
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsServicesModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 text-lg"
              >
                ✕
              </button>
            </div>

            {/* Բալանս և ընթացիկ կարգավիճակ */}
            <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="text-slate-600">Ձեր կարգավիճակը՝</span>
                {userAccountType === "dealer" ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold">
                    🏢 Դիլեր
                  </span>
                ) : userAccountType === "vip" ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                    👑 VIP
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-semibold">
                    Ստանդարտ
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-600">Բալանս՝</span>
                <strong className="text-emerald-600">
                  {walletBalance.toLocaleString()} ֏
                </strong>
                <button
                  type="button"
                  onClick={() => {
                    setIsServicesModalOpen(false);
                    setIsTopupModalOpen(true);
                  }}
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded-md font-medium"
                >
                  + Լիցքավորել
                </button>
              </div>
            </div>

            {/* 3 ներդիրներ (Tabs) */}
            <div className="grid grid-cols-3 gap-2 mt-4">
              <button
                type="button"
                onClick={() => setServiceTab("top")}
                className={`p-2.5 sm:p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  serviceTab === "top"
                    ? "border-amber-400 bg-amber-50/80"
                    : "border-slate-200 hover:border-amber-300"
                }`}
              >
                <div className="text-sm sm:text-base font-bold text-slate-900">🔥 TOP</div>
                <div className="text-[11px] sm:text-xs text-slate-500">1 հայտարարություն</div>
              </button>

              <button
                type="button"
                onClick={() => setServiceTab("vip")}
                className={`p-2.5 sm:p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  serviceTab === "vip"
                    ? "border-purple-400 bg-purple-50/80"
                    : "border-slate-200 hover:border-purple-300"
                }`}
              >
                <div className="text-sm sm:text-base font-bold text-slate-900">👑 VIP</div>
                <div className="text-[11px] sm:text-xs text-slate-500">Մինչև 10 մեքենա</div>
              </button>

              <button
                type="button"
                onClick={() => setServiceTab("dealer")}
                className={`p-2.5 sm:p-3 rounded-xl border-2 text-left transition cursor-pointer ${
                  serviceTab === "dealer"
                    ? "border-sky-400 bg-sky-50/80"
                    : "border-slate-200 hover:border-sky-300"
                }`}
              >
                <div className="text-sm sm:text-base font-bold text-slate-900">🏢 Դիլեր</div>
                <div className="text-[11px] sm:text-xs text-slate-500">Անսահմանափակ</div>
              </button>
            </div>

            {/* 1. TOP բաժին */}
            {serviceTab === "top" && (
              <div className="mt-4 space-y-3">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 space-y-1">
                  <div className="font-bold">Ի՞նչ է տալիս 🔥 TOP հայտարարությունը․</div>
                  <ul className="list-disc list-inside space-y-0.5 text-amber-900">
                    <li>Հայտարարությունը միշտ ցուցադրվում է ցուցակի ամենավերևում</li>
                    <li>Ստանում է ոսկեգույն ֆոն, շրջանակ և 🔥 TOP պիտակ</li>
                    <li>Ապահովում է մինչև 5 անգամ ավելի շատ դիտումներ</li>
                  </ul>
                </div>

                {!walletUser ? (
                  <p className="text-sm text-center text-slate-500 py-3">
                    TOP ակտիվացնելու համար խնդրում ենք մուտք գործել Ձեր հաշիվ։
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Ընտրեք Ձեր հայտարարությունը․
                      </label>
                      <select
                        value={selectedTopCarId ?? ""}
                        onChange={(e) => setSelectedTopCarId(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="">-- Ընտրել մեքենան --</option>
                        {cars
                          .filter((c) => c.user_id === walletUser.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.make} {c.model} ({c.year}) — {c.price.toLocaleString()} $
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      {topPackages.map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          disabled={buyingTop}
                          onClick={() => {
                            const chosen = cars.find((c) => c.id === selectedTopCarId);
                            if (!chosen) {
                              alert("Խնդրում ենք նախ ընտրել մեքենան ցուցակից");
                              return;
                            }
                            setTopModalCar(chosen);
                            setIsServicesModalOpen(false);
                            setTimeout(() => handleBuyTopPackage(pkg), 50);
                          }}
                          className="w-full flex items-center justify-between p-3 rounded-xl border border-amber-200 hover:border-amber-400 hover:bg-amber-50/60 transition text-left"
                        >
                          <div>
                            <div className="font-bold text-slate-900 text-sm">
                              {pkg.days} օր TOP-ում
                            </div>
                            <div className="text-xs text-slate-500">
                              Ցուցակի ամենավերևում + 🔥 պիտակ
                            </div>
                          </div>
                          <span className="font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-lg text-sm">
                            {pkg.price.toLocaleString()} ֏
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 2. VIP բաժին */}
            {serviceTab === "vip" && (
              <div className="mt-4 space-y-3">
                <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-xs sm:text-sm text-purple-950 space-y-1">
                  <div className="font-bold">Ի՞նչ է տալիս 👑 VIP կարգավիճակը․</div>
                  <ul className="list-disc list-inside space-y-0.5 text-purple-900">
                    <li>Մինչև <strong>10 ակտիվ հայտարարություն</strong> միաժամանակ (3-ի փոխարեն)</li>
                    <li>Ձեր բոլոր քարտերը ստանում են <strong>մանուշակագույն ֆոն և շրջանակ</strong></li>
                    <li>👑 VIP նշան Ձեր անվան և հայտարարությունների կողքին</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  {[
                    { days: 7, price: 900 },
                    { days: 15, price: 1500 },
                    { days: 30, price: 2500 },
                  ].map((plan) => (
                    <button
                      key={plan.days}
                      type="button"
                      disabled={buyingService}
                      onClick={() => handleBuyAccountPlan("vip", plan.days, plan.price)}
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-purple-200 hover:border-purple-400 hover:bg-purple-50/60 transition text-left"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-sm">
                          👑 VIP փաթեթ — {plan.days} օր
                        </div>
                        <div className="text-xs text-slate-500">
                          Մինչև 10 հայտարարություն + մանուշակագույն դիզայն
                        </div>
                      </div>
                      <span className="font-bold text-purple-700 bg-purple-100 px-3 py-1 rounded-lg text-sm">
                        {plan.price.toLocaleString()} ֏
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Դիլեր բաժին */}
            {serviceTab === "dealer" && (
              <div className="mt-4 space-y-3">
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs sm:text-sm text-sky-950 space-y-1">
                  <div className="font-bold">Ի՞նչ է տալիս 🏢 Դիլեր փաթեթը․</div>
                  <ul className="list-disc list-inside space-y-0.5 text-sky-900">
                    <li><strong>Անսահմանափակ</strong> քանակությամբ հայտարարություններ</li>
                    <li>Ձեր բոլոր քարտերը ստանում են <strong>կապույտ ֆոն և շրջանակ</strong></li>
                    <li>Պաշտոնական <strong>Դիլեր ✓</strong> նշան և առանձին վաճառողի էջ</li>
                  </ul>
                </div>

                <div className="space-y-2">
                  {[
                    { days: 30, price: 2900 },
                    { days: 90, price: 6900 },
                    { days: 365, price: 12900 },
                  ].map((plan) => (
                    <button
                      key={plan.days}
                      type="button"
                      disabled={buyingService}
                      onClick={() => handleBuyAccountPlan("dealer", plan.days, plan.price)}
                      className="w-full flex items-center justify-between p-3 rounded-xl border border-sky-200 hover:border-sky-400 hover:bg-sky-50/60 transition text-left"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-sm">
                          🏢 Դիլեր փաթեթ — {plan.days} օր
                        </div>
                        <div className="text-xs text-slate-500">
                          Անսահմանափակ հայտարարություններ + կապույտ դիզայն
                        </div>
                      </div>
                      <span className="font-bold text-sky-700 bg-sky-100 px-3 py-1 rounded-lg text-sm">
                        {plan.price.toLocaleString()} ֏
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* === TELCELL / EVOCABANK ԲԱԼԱՆՍԻ ԼԻՑՔԱՎՈՐՄԱՆ ՊԱՏՈՒՀԱՆ === */}
      {isTopupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl my-auto">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-bold text-slate-900">
                💳 Բալանսի լիցքավորում
              </h3>
              <button
                type="button"
                onClick={() => setIsTopupModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-xl"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-600 mb-3">
              Ընթացիկ բալանս՝{" "}
              <strong className="text-emerald-600">
                {walletBalance.toLocaleString()} ֏
              </strong>
            </p>

            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ընտրեք գումարը (AMD)
            </label>
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[800, 1500, 3400, 5000, 10000, 20000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopupAmount(amt)}
                  className={`py-2 rounded-xl text-sm font-bold border transition ${
                    topupAmount === amt
                      ? "bg-orange-500 text-white border-orange-500"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {amt.toLocaleString()} ֏
                </button>
              ))}
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-4 text-sm text-slate-800 space-y-2">
              <div className="font-bold text-orange-700 flex items-center justify-between">
                <span>🟠 Telcell Wallet / Տերմինալ</span>
                <span className="text-xs font-semibold text-slate-600">
                  Artur Karoyan
                </span>
              </div>

              <div className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-orange-100">
                <span className="text-xs text-slate-500">Telcell ID՝</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-slate-900 select-all">
                    22901088
                  </strong>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText("22901088")}
                    className="text-[11px] bg-orange-100 hover:bg-orange-200 text-orange-800 px-2 py-0.5 rounded font-semibold"
                  >
                    Պատճենել
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-orange-100">
                <span className="text-xs text-slate-500">Հեռախոս՝</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-slate-900 select-all">
                    +37498677735
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText("+37498677735")
                    }
                    className="text-[11px] bg-orange-100 hover:bg-orange-200 text-orange-800 px-2 py-0.5 rounded font-semibold"
                  >
                    Պատճենել
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-orange-100">
                <span className="text-xs text-slate-500">EvocaBank հաշիվ՝</span>
                <div className="flex items-center gap-2">
                  <strong className="font-mono text-xs text-slate-900 select-all">
                    1660078917983200
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText("1660078917983200")
                    }
                    className="text-[11px] bg-orange-100 hover:bg-orange-200 text-orange-800 px-2 py-0.5 rounded font-semibold"
                  >
                    Պատճենել
                  </button>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-xs">
                <span className="text-slate-600">Փոխանցվող գումարը՝</span>
                <strong className="text-base text-orange-700">
                  {topupAmount.toLocaleString()} ֏
                </strong>
              </div>

              <div className="text-xs text-slate-600 border-t border-orange-200/70 pt-2">
                Նպատակը դաշտում նշեք ձեր էլ․ փոստը՝{" "}
                <strong className="select-all">{walletUser?.email}</strong>
              </div>
            </div>

            <button
              type="button"
              disabled={topupSubmitting}
              onClick={handleSubmitTopup}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-50"
            >
              {topupSubmitting
                ? "Ուղարկվում է..."
                : "✓ Վճարել եմ (Ուղարկել հայտ)"}
            </button>
          </div>
        </div>
      )}

      {/* === 🔥 TOP ՓԱԹԵԹԻ ԳՆՄԱՆ ՊԱՏՈՒՀԱՆ === */}
      {topModalCar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-slate-900">
                🔥 Դարձնել TOP հայտարարություն
              </h3>
              <button
                type="button"
                onClick={() => setTopModalCar(null)}
                className="text-slate-400 hover:text-slate-700 text-xl"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {topModalCar.make} {topModalCar.model} ({topModalCar.year}) • Ձեր
              բալանսը՝ <strong>{walletBalance.toLocaleString()} ֏</strong>
            </p>

            <div className="space-y-2.5 mb-4">
              {topPackages.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  disabled={buyingTop}
                  onClick={() => handleBuyTopPackage(pkg)}
                  className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 transition text-left"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {pkg.days} օր TOP-ում
                    </div>
                    <div className="text-xs text-slate-500">
                      Ցուցակի ամենավերևում + 🔥 պիտակ
                    </div>
                  </div>
                  <div className="font-extrabold text-amber-600 text-base">
                    {pkg.price.toLocaleString()} ֏
                  </div>
                </button>
              ))}
            </div>

            {walletBalance < 800 && (
              <button
                type="button"
                onClick={() => {
                  setTopModalCar(null);
                  setIsTopupModalOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
              >
                + Լիցքավորել բալանսը ({walletBalance} ֏)
              </button>
            )}
          </div>
        </div>
      )}
      {isAdmin && showAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white w-full max-w-3xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <span className="font-bold text-amber-400">
                Կառավարում ({adminProfiles.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAdminModal(false)}
                className="px-3 py-1 rounded-lg bg-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 border-b">
              <input
                type="text"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Որոնել անունով, հեռախոսով կամ email-ով..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-slate-100">
              {adminLoading ? (
                <p className="text-center text-sm text-slate-500 py-6">Բեռնվում է...</p>
              ) : (
                filteredUsers.map((u) => (
                  <div
                    key={u.id}
                    className="bg-white rounded-xl p-3 border border-slate-200 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-slate-900">
                          {u.full_name || "Անանուն"}
                        </p>
                        <p className="text-xs text-slate-600">
                          {u.phone} • {u.email}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase bg-amber-100 text-amber-800">
                        {u.account_type || "regular"}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs bg-slate-50 px-2.5 py-1.5 rounded-lg">
                      <span>
                        Բալանս՝{" "}
                        <b className="text-emerald-700">
                          {Number(u.balance || 0).toLocaleString()} ֏
                        </b>
                      </span>
                      <span>
                        Max հայտ.՝ <b>{u.max_ads ?? 3}</b>
                      </span>
                      <span>
                        TOP՝ <b>{u.free_tops_left ?? 0}</b>
                      </span>
                      <span>
                        Մինչև՝{" "}
                        <b>
                          {u.vip_or_dealer_until
                            ? new Date(u.vip_or_dealer_until).toLocaleDateString("hy-AM")
                            : "—"}
                        </b>
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const add = prompt("Գումար (դրամ)՝", "1000");
                          if (!add || isNaN(Number(add))) return;
                          updateUserProfile(u.id, {
                            balance: Math.max(0, Number(u.balance || 0) + Number(add)),
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        + Լիցքավորել
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const input = prompt("Քանի՞ օրով տալ / երկարացնել VIP կարգավիճակը:", "30");
                          if (!input) return;
                          const days = Number(input);
                          if (isNaN(days) || days <= 0) return;

                          const now = new Date();
                          const currentUntil = u.vip_or_dealer_until
                            ? new Date(u.vip_or_dealer_until)
                            : now;
                          const baseDate = currentUntil > now ? currentUntil : now;
                          baseDate.setDate(baseDate.getDate() + days);

                          updateUserProfile(u.id, {
                            account_type: "vip",
                            max_ads: 10,
                            free_tops_left: (Number(u.free_tops_left) || 0) + 10,
                            vip_or_dealer_until: baseDate.toISOString(),
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold"
                      >
                        VIP (+ օր)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const input = prompt("Քանի՞ օրով տալ / երկարացնել Dealer կարգավիճակը:", "30");
                          if (!input) return;
                          const days = Number(input);
                          if (isNaN(days) || days <= 0) return;

                          const now = new Date();
                          const currentUntil = u.vip_or_dealer_until
                            ? new Date(u.vip_or_dealer_until)
                            : now;
                          const baseDate = currentUntil > now ? currentUntil : now;
                          baseDate.setDate(baseDate.getDate() + days);

                          updateUserProfile(u.id, {
                            account_type: "dealer",
                            max_ads: 100,
                            free_tops_left: (Number(u.free_tops_left) || 0) + 30,
                            vip_or_dealer_until: baseDate.toISOString(),
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-xs font-semibold"
                      >
                        Dealer (+ օր)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updateUserProfile(u.id, {
                            account_type: "regular",
                            max_ads: 3,
                            vip_or_dealer_until: null,
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        Regular
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}






