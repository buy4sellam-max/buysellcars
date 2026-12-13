"use client";

import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "../lib/supabase";
import type { User } from "@supabase/supabase-js";

interface Car {
  id: number;
  created_at?: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  fuel: string;
  transmission: string;
  location: string;
  image_url: string;
  description: string;
  phone: string;
  vin?: string;
  user_id?: string;
  body_type?: string;
  steering?: string;
  customs_cleared?: boolean;
}

const CAR_MODELS_BY_MAKE: Record<string, string[]> = {
  Toyota: ["Camry", "Corolla", "RAV4", "Prius", "Land Cruiser", "Prado", "Highlander", "C-HR", "Avalon", "Yaris", "Sienna", "Tacoma", "Tundra", "4Runner"],
  Nissan: ["Altima", "Kicks", "Rogue", "Sentra", "Pathfinder", "Juke", "Versa", "Maxima", "Murano", "X-Trail", "Tiida", "Teana", "Qashqai", "Note", "Patrol"],
  BMW: ["1 Series", "2 Series", "3 Series", "4 Series", "5 Series", "6 Series", "7 Series", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "M3", "M4", "M5"],
  "Mercedes-Benz": ["A-Class", "B-Class", "C-Class", "E-Class", "S-Class", "CLA", "CLS", "GLA", "GLB", "GLC", "GLE", "GLS", "G-Class", "Sprinter", "Vito"],
  Hyundai: ["Elantra", "Sonata", "Tucson", "Santa Fe", "Accent", "Kona", "Palisade", "Veloster", "Ioniq", "Creta", "Solaris"],
  Kia: ["Rio", "Optima", "K5", "Sportage", "Sorento", "Forte", "Soul", "Seltos", "Cerato", "Ceed", "Carnival", "Stinger"],
  Honda: ["Civic", "Accord", "CR-V", "HR-V", "Pilot", "Fit", "Odyssey", "Insight", "Ridgeline"],
  Ford: ["Focus", "Fusion", "Mustang", "Escape", "Explorer", "Edge", "F-150", "Fiesta", "Mondeo", "Transit"],
  Chevrolet: ["Cruze", "Malibu", "Equinox", "Camaro", "Tahoe", "Trax", "Impala", "Spark", "Aveo", "Suburban", "Volt"],
  Lexus: ["ES", "IS", "GS", "LS", "RX", "NX", "UX", "GX", "LX", "CT"],
  Audi: ["A3", "A4", "A5", "A6", "A7", "A8", "Q3", "Q5", "Q7", "Q8", "TT", "e-tron"],
  Volkswagen: ["Jetta", "Passat", "Golf", "Tiguan", "Touareg", "Polo", "Arteon", "Atlas", "Caddy"],
  Mazda: ["Mazda 2", "Mazda 3", "Mazda 6", "CX-3", "CX-30", "CX-5", "CX-9", "MX-5"],
  Subaru: ["Impreza", "Legacy", "Forester", "Outback", "Crosstrek", "XV", "WRX"],
  Mitsubishi: ["Lancer", "Outlander", "ASX", "Pajero", "Eclipse Cross", "Galant"],
  Infiniti: ["Q30", "Q50", "Q60", "Q70", "QX50", "QX55", "QX60", "QX70", "QX80"],
  Lada: ["Niva", "Vesta", "Granta", "Priora", "Largus", "2107"],
  Porsche: ["Cayenne", "Macan", "Panamera", "911", "Taycan"],
  LandRover: ["Range Rover", "Range Rover Sport", "Range Rover Evoque", "Range Rover Velar", "Discovery", "Defender"],
  Jeep: ["Grand Cherokee", "Cherokee", "Wrangler", "Compass", "Renegade"],
  Tesla: ["Model 3", "Model Y", "Model S", "Model X"],
  Volvo: ["S60", "S90", "XC40", "XC60", "XC90"],
  Opel: ["Astra", "Vectra", "Zafira", "Corsa", "Insignia", "Mokka"],
};

export default function Home() {
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);

  // View mode: all cars vs my cars
  const [viewMode, setViewMode] = useState<"all" | "my">("all");

  // Filter & Sort states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMake, setSelectedMake] = useState("Բոլոր մակնիշները");
  const [selectedModel, setSelectedModel] = useState("Բոլոր մոդելները");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [priceFrom, setPriceFrom] = useState("");
  const [priceTo, setPriceTo] = useState("");
  const [selectedSteering, setSelectedSteering] = useState("Բոլորը");
  const [selectedCustoms, setSelectedCustoms] = useState("Բոլորը");
  const [sortBy, setSortBy] = useState("newest");

  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Auth states
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  // Add Car form states + Autocomplete states
  const [make, setMake] = useState("");
  const [showMakeDropdown, setShowMakeDropdown] = useState(false);
  const [model, setModel] = useState("");
  const [showModelDropdown, setShowModelDropdown] = useState(false);

  const [year, setYear] = useState(2020);
  const [price, setPrice] = useState("");
  const [mileage, setMileage] = useState("");
  const [fuel, setFuel] = useState("Բենզին");
  const [transmission, setTransmission] = useState("Ավտոմատ");
  const [bodyType, setBodyType] = useState("Սեդան");
  const [steering, setSteering] = useState("Ձախ");
  const [customsCleared, setCustomsCleared] = useState(true);
  const [location, setLocation] = useState("Երևան");
  const [vin, setVin] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  const fetchCars = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error("Սխալ բեռնելիս:", error.message);
    } else if (data) {
      setCars(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCars();

    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.user_metadata?.phone) {
        setPhone(currentUser.user_metadata.phone);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser?.user_metadata?.phone) {
        setPhone(currentUser.user_metadata.phone);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleOpenAddModal = () => {
    if (!user) {
      setAuthError("");
      setIsAuthModalOpen(true);
    } else {
      if (user.user_metadata?.phone && !phone) {
        setPhone(user.user_metadata.phone);
      }
      setIsAddModalOpen(true);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        if (!authPhone.trim()) {
          throw new Error("Խնդրում ենք մուտքագրել հեռախոսահամարը");
        }
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword,
          options: {
            data: {
              phone: authPhone.trim(),
            },
          },
        });
        if (error) throw error;

        if (data.user) {
          setPhone(authPhone.trim());
          setIsAuthModalOpen(false);
          setIsAddModalOpen(true);
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword,
        });
        if (error) throw error;

        if (data.user?.user_metadata?.phone) {
          setPhone(data.user.user_metadata.phone);
        }
        setIsAuthModalOpen(false);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Սխալ տեղի ունեցավ մուտք գործելիս";
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setPhone("");
    setViewMode("all");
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

  const handleUpdatePrice = async (car: Car) => {
    const newPriceStr = prompt(
      `Մուտքագրեք նոր գինը ($) ${car.make} ${car.model}-ի համար.`,
      String(car.price)
    );
    if (!newPriceStr) return;
    const newPrice = Number(newPriceStr);
    if (isNaN(newPrice) || newPrice <= 0) {
      alert("Խնդրում ենք մուտքագրել ճիշտ թիվ");
      return;
    }

    const { error } = await supabase
      .from("cars")
      .update({ price: newPrice })
      .eq("id", car.id);

    if (error) {
      alert("Գինը թարմացնելու սխալ: " + error.message);
    } else {
      setCars((prev) =>
        prev.map((c) => (c.id === car.id ? { ...c, price: newPrice } : c))
      );
    }
  };

  // Բոլոր թույլատրելի մակնիշների ցանկը (այբբենական)
  const allValidMakes = useMemo(() => {
    return Object.keys(CAR_MODELS_BY_MAKE).sort((a, b) => a.localeCompare(b));
  }, []);

  const makes = useMemo(() => {
    return ["Բոլոր մակնիշները", ...allValidMakes];
  }, [allValidMakes]);

  // Ավտոմատ առաջարկվող մակնիշներ՝ ըստ հավաքված տառերի
  const filteredMakeSuggestions = useMemo(() => {
    const query = make.trim().toLowerCase();
    if (!query) return allValidMakes;
    return allValidMakes.filter((m) => m.toLowerCase().startsWith(query));
  }, [make, allValidMakes]);

  // Ավտոմատ առաջարկվող մոդելներ՝ ըստ ընտրված մակնիշի և հավաքված տառերի
  const validModelsForCurrentMake = useMemo(() => {
    const matchedMakeKey = allValidMakes.find(
      (m) => m.toLowerCase() === make.trim().toLowerCase()
    );
    if (!matchedMakeKey) return [];
    return [...CAR_MODELS_BY_MAKE[matchedMakeKey]].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [make, allValidMakes]);

  const filteredModelSuggestions = useMemo(() => {
    const query = model.trim().toLowerCase();
    if (!query) return validModelsForCurrentMake;
    return validModelsForCurrentMake.filter((mod) =>
      mod.toLowerCase().includes(query)
    );
  }, [model, validModelsForCurrentMake]);

  const availableModels = useMemo(() => {
    if (selectedMake === "Բոլոր մակնիշները") {
      return ["Բոլոր մոդելները"];
    }
    const predefinedKey = allValidMakes.find(
      (k) => k.toLowerCase() === selectedMake.toLowerCase()
    );
    const list = predefinedKey
      ? [...CAR_MODELS_BY_MAKE[predefinedKey]].sort((a, b) =>
          a.localeCompare(b)
        )
      : [];
    return ["Բոլոր մոդելները", ...list];
  }, [selectedMake, allValidMakes]);

  const yearsList = useMemo(() => {
    const arr: number[] = [];
    for (let y = 2026; y >= 1990; y--) {
      arr.push(y);
    }
    return arr;
  }, []);

  const handleMakeChange = (newMake: string) => {
    setSelectedMake(newMake);
    setSelectedModel("Բոլոր մոդելները");
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedMake("Բոլոր մակնիշները");
    setSelectedModel("Բոլոր մոդելները");
    setYearFrom("");
    setYearTo("");
    setPriceFrom("");
    setPriceTo("");
    setSelectedSteering("Բոլորը");
    setSelectedCustoms("Բոլորը");
    setSortBy("newest");
  };

  const filteredCars = useMemo(() => {
    const result = cars.filter((car) => {
      if (viewMode === "my" && user) {
        if (car.user_id !== user.id) return false;
      }

      const matchesSearch =
        !searchQuery.trim() ||
        car.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
        car.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (car.vin && car.vin.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesMake =
        selectedMake === "Բոլոր մակնիշները" ||
        car.make.trim().toLowerCase() === selectedMake.toLowerCase();

      const matchesModel =
        selectedModel === "Բոլոր մոդելները" ||
        car.model.trim().toLowerCase() === selectedModel.toLowerCase();

      const matchesYearFrom = !yearFrom || car.year >= Number(yearFrom);
      const matchesYearTo = !yearTo || car.year <= Number(yearTo);

      const matchesPriceFrom = !priceFrom || car.price >= Number(priceFrom);
      const matchesPriceTo = !priceTo || car.price <= Number(priceTo);

      const matchesSteering =
        selectedSteering === "Բոլորը" ||
        (car.steering || "Ձախ") === selectedSteering;

      const isCleared = car.customs_cleared !== false;
      const matchesCustoms =
        selectedCustoms === "Բոլորը" ||
        (selectedCustoms === "Այո" && isCleared) ||
        (selectedCustoms === "Ոչ" && !isCleared);

      return (
        matchesSearch &&
        matchesMake &&
        matchesModel &&
        matchesYearFrom &&
        matchesYearTo &&
        matchesPriceFrom &&
        matchesPriceTo &&
        matchesSteering &&
        matchesCustoms
      );
    });

    return [...result].sort((a, b) => {
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      if (sortBy === "year_desc") return b.year - a.year;
      return b.id - a.id;
    });
  }, [
    cars,
    viewMode,
    user,
    searchQuery,
    selectedMake,
    selectedModel,
    yearFrom,
    yearTo,
    priceFrom,
    priceTo,
    selectedSteering,
    selectedCustoms,
    sortBy,
  ]);

  const myCarsCount = useMemo(() => {
    if (!user) return 0;
    return cars.filter((c) => c.user_id === user.id).length;
  }, [cars, user]);

  const handleAddCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsAddModalOpen(false);
      setIsAuthModalOpen(true);
      return;
    }

    // Ստուգում ենք, որ մակնիշն ու մոդելը ճշգրիտ համապատասխանեն մեր բազայի ցանկին
    const exactMake = allValidMakes.find(
      (m) => m.toLowerCase() === make.trim().toLowerCase()
    );
    if (!exactMake) {
      alert("Խնդրում ենք ընտրել մակնիշը բացվող ցանկից (օր.՝ Nissan, Toyota):");
      return;
    }

    const exactModel = CAR_MODELS_BY_MAKE[exactMake].find(
      (mod) => mod.toLowerCase() === model.trim().toLowerCase()
    );
    if (!exactModel) {
      alert(
        `Խնդրում ենք ընտրել ${exactMake}-ի մոդելը բացվող ցանկից (օր.՝ ${CAR_MODELS_BY_MAKE[exactMake][0]}):`
      );
      return;
    }

    if (!price) return;

    setSubmitting(true);
    let uploadedImageUrl =
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80";

    try {
      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("car-images")
          .upload(fileName, imageFile);

        if (uploadError) {
          throw new Error("Նկարի վերբեռնման սխալ: " + uploadError.message);
        }

        const { data: publicUrlData } = supabase.storage
          .from("car-images")
          .getPublicUrl(fileName);

        uploadedImageUrl = publicUrlData.publicUrl;
      }

      const { error: insertError } = await supabase.from("cars").insert([
        {
          make: exactMake,
          model: exactModel,
          year: Number(year),
          price: Number(price),
          mileage: Number(mileage) || 0,
          fuel,
          transmission,
          body_type: bodyType,
          steering,
          customs_cleared: customsCleared,
          location: location.trim() || "Երևան",
          vin: vin.trim().toUpperCase(),
          image_url: uploadedImageUrl,
          description: description.trim(),
          phone: phone.trim() || user.user_metadata?.phone || "+374 99 000000",
          user_id: user.id,
        },
      ]);

      if (insertError) {
        throw new Error("Բազայում պահպանելու սխալ: " + insertError.message);
      }

      setMake("");
      setModel("");
      setYear(2020);
      setPrice("");
      setMileage("");
      setFuel("Բենզին");
      setTransmission("Ավտոմատ");
      setBodyType("Սեդան");
      setSteering("Ձախ");
      setCustomsCleared(true);
      setLocation("Երևան");
      setVin("");
      setDescription("");
      setImageFile(null);
      setIsAddModalOpen(false);

      await fetchCars();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Անհայտ սխալ տեղի ունեցավ";
      alert(message);
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveFilters =
    searchQuery ||
    selectedMake !== "Բոլոր մակնիշները" ||
    selectedModel !== "Բոլոր մոդելները" ||
    yearFrom ||
    yearTo ||
    priceFrom ||
    priceTo ||
    selectedSteering !== "Բոլորը" ||
    selectedCustoms !== "Բոլորը";

  const isExactMakeSelected = allValidMakes.some(
    (m) => m.toLowerCase() === make.trim().toLowerCase()
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <button
            onClick={() => setViewMode("all")}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base sm:text-lg">
              BS
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              BuySell<span className="text-blue-600">Cars</span>
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-3">
            {user ? (
              <>
                <button
                  onClick={() =>
                    setViewMode(viewMode === "my" ? "all" : "my")
                  }
                  className={`font-medium px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap ${
                    viewMode === "my"
                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  Իմ էջը ({myCarsCount})
                </button>
                <button
                  onClick={handleLogout}
                  className="text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-medium px-2.5 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap"
                >
                  Դուրս գալ
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setIsAuthModalOpen(true);
                }}
                className="text-slate-700 hover:text-blue-600 bg-slate-100 hover:bg-slate-200 font-medium px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer"
              >
                Մուտք
              </button>
            )}

            <button
              onClick={handleOpenAddModal}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer shadow-sm whitespace-nowrap"
            >
              + Ավելացնել
            </button>
          </div>
        </div>
      </header>

      {viewMode === "all" && (
        <section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-10 px-3 sm:px-4 w-full">
          <div className="max-w-6xl mx-auto text-center">
            <h1 className="text-2xl sm:text-4xl font-extrabold mb-2">
              Ավտոմեքենաների առքուվաճառք Հայաստանում
            </h1>
            <p className="text-slate-300 text-xs sm:text-base mb-6">
              Գտիր քո մեքենան ըստ մակնիշի, մոդելի, գնի և տեխնիկական տվյալների
            </p>

            {/* List.am ոճի ֆիլտրերի վահանակ */}
            <div className="bg-white p-3.5 sm:p-5 rounded-2xl shadow-xl text-left">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Մակնիշ
                  </label>
                  <select
                    value={selectedMake}
                    onChange={(e) => handleMakeChange(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {makes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Մոդել
                  </label>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    disabled={selectedMake === "Բոլոր մակնիշները"}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 disabled:opacity-50 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {availableModels.map((mod) => (
                      <option key={mod} value={mod}>
                        {mod}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Տարեթիվ (սկսած)
                  </label>
                  <select
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="">Ցանկացած</option>
                    {yearsList.map((y) => (
                      <option key={y} value={y}>
                        {y} թ.-ից
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Տարեթիվ (մինչև)
                  </label>
                  <select
                    value={yearTo}
                    onChange={(e) => setYearTo(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="">Ցանկացած</option>
                    {yearsList.map((y) => (
                      <option key={y} value={y}>
                        մինչև {y} թ.
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Գինը սկսած ($)
                  </label>
                  <input
                    type="number"
                    placeholder="օր.՝ 5000"
                    value={priceFrom}
                    onChange={(e) => setPriceFrom(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Գինը մինչև ($)
                  </label>
                  <input
                    type="number"
                    placeholder="օր.՝ 20000"
                    value={priceTo}
                    onChange={(e) => setPriceTo(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Ղեկը
                  </label>
                  <select
                    value={selectedSteering}
                    onChange={(e) => setSelectedSteering(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Բոլորը">Բոլորը</option>
                    <option value="Ձախ">Ձախ</option>
                    <option value="Աջ">Աջ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 uppercase">
                    Մաքսազերծված
                  </label>
                  <select
                    value={selectedCustoms}
                    onChange={(e) => setSelectedCustoms(e.target.value)}
                    className="w-full px-3 py-2 text-slate-800 bg-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Բոլորը">Բոլորը</option>
                    <option value="Այո">Այո (մաքսազերծված)</option>
                    <option value="Ոչ">Ոչ (մաքսազերծված չէ)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="Արագ որոնում (մակնիշ, մոդել կամ VIN կոդ)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-slate-900 bg-slate-50 border border-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500 text-sm rounded-xl"
                />
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium text-xs sm:text-sm rounded-xl transition cursor-pointer whitespace-nowrap"
                  >
                    Մաքրել ֆիլտրերը
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800">
              {viewMode === "my"
                ? `Իմ հայտարարությունները (${filteredCars.length})`
                : `Հայտարարություններ (${filteredCars.length})`}
            </h2>
            {viewMode === "my" && (
              <button
                onClick={() => setViewMode("all")}
                className="text-xs text-blue-600 hover:underline font-medium cursor-pointer"
              >
                ← Վերադառնալ բոլորին
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Դասավորել՝</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="newest">Նորերը սկզբում</option>
              <option value="price_asc">Գինը՝ էժանից թանկ</option>
              <option value="price_desc">Գինը՝ թանկից էժան</option>
              <option value="year_desc">Տարեթիվը՝ նորից հին</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-slate-500">
            Բեռնվում են հայտարարությունները...
          </div>
        ) : filteredCars.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center">
            <p className="text-slate-600 font-medium text-base sm:text-lg mb-2">
              {viewMode === "my"
                ? "Դուք դեռ չունեք տեղադրված հայտարարություններ"
                : "Այս պահանջներին համապատասխան մեքենաներ չգտնվեցին"}
            </p>
            <p className="text-slate-400 text-xs sm:text-sm mb-6">
              {viewMode === "my"
                ? "Տեղադրեք ձեր առաջին ավտոմեքենայի հայտարարությունը հիմա"
                : "Փորձեք փոխել որոնման ֆիլտրերը կամ ավելացրեք նոր հայտարարություն"}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {viewMode === "all" && hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
                >
                  Ցուցադրել բոլորը
                </button>
              )}
              <button
                onClick={handleOpenAddModal}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
              >
                + Ավելացնել հայտարարություն
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredCars.map((car) => {
              const isOwner = user && car.user_id === user.id;
              return (
                <div
                  key={car.id}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                >
                  <div
                    className="relative h-48 bg-slate-200 cursor-pointer"
                    onClick={() => setSelectedCar(car)}
                  >
                    <img
                      src={car.image_url}
                      alt={`${car.make} ${car.model}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 right-3 bg-slate-900/80 text-white text-xs font-semibold px-2.5 py-1 rounded-md">
                      {car.year} թ.
                    </span>
                    {car.customs_cleared === false && (
                      <span className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        Մաքսազերծված չէ
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h3
                        onClick={() => setSelectedCar(car)}
                        className="font-bold text-base text-slate-900 mb-1 hover:text-blue-600 cursor-pointer"
                      >
                        {car.make} {car.model}
                      </h3>
                      <p className="text-blue-600 font-extrabold text-xl mb-3">
                        ${car.price.toLocaleString()}
                      </p>

                      <div className="space-y-1 text-xs text-slate-500 border-t border-slate-100 pt-3">
                        <div className="flex justify-between">
                          <span>Վազքը՝</span>
                          <span className="font-medium text-slate-700">
                            {car.mileage.toLocaleString()} կմ
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Շարժիչ / Ղեկ՝</span>
                          <span className="font-medium text-slate-700">
                            {car.fuel} • {car.steering || "Ձախ"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Վայրը՝</span>
                          <span className="font-medium text-slate-700">
                            {car.location}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      <button
                        onClick={() => setSelectedCar(car)}
                        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 rounded-lg text-xs transition cursor-pointer"
                      >
                        Դիտել մանրամասները
                      </button>

                      {isOwner && (
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                          <button
                            onClick={() => handleUpdatePrice(car)}
                            className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-medium py-1.5 rounded-lg text-xs transition cursor-pointer"
                          >
                            Փոխել գինը
                          </button>
                          <button
                            onClick={() => handleDeleteCar(car.id)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 font-medium py-1.5 rounded-lg text-xs transition cursor-pointer"
                          >
                            Ջնջել
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Մեքենայի մանրամասների պատուհան */}
      {selectedCar && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedCar(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-64 bg-slate-200">
              <img
                src={selectedCar.image_url}
                alt={`${selectedCar.make} ${selectedCar.model}`}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedCar(null)}
                className="absolute top-3 right-3 bg-white/90 hover:bg-white text-slate-900 w-8 h-8 rounded-full font-bold flex items-center justify-center cursor-pointer shadow"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900">
                    {selectedCar.make} {selectedCar.model}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {selectedCar.year} թ. • {selectedCar.location}
                  </p>
                </div>
                <span className="text-2xl font-extrabold text-blue-600">
                  ${selectedCar.price.toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl text-sm mb-4">
                <div>
                  <span className="text-slate-400 block text-xs">Վազքը</span>
                  <span className="font-semibold">
                    {selectedCar.mileage.toLocaleString()} կմ
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">Վառելիք</span>
                  <span className="font-semibold">{selectedCar.fuel}</span>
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
                  <span className="text-slate-400 block text-xs">Թափք / Ղեկ</span>
                  <span className="font-semibold">
                    {selectedCar.body_type || "Սեդան"} •{" "}
                    {selectedCar.steering || "Ձախ"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">
                    Մաքսազերծված
                  </span>
                  <span className="font-semibold">
                    {selectedCar.customs_cleared === false ? "Ոչ" : "Այո"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs">Հեռախոս</span>
                  <span className="font-semibold text-blue-600">
                    {selectedCar.phone}
                  </span>
                </div>
                {selectedCar.vin && (
                  <div className="col-span-2 border-t border-slate-200 pt-2 mt-1">
                    <span className="text-slate-400 block text-xs">
                      VIN կոդ
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tracking-wider">
                      {selectedCar.vin}
                    </span>
                  </div>
                )}
              </div>

              {selectedCar.description && (
                <p className="text-sm text-slate-600 mb-5 leading-relaxed">
                  {selectedCar.description}
                </p>
              )}

              <a
                href={`tel:${selectedCar.phone}`}
                className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
              >
                Զանգահարել վաճառողին ({selectedCar.phone})
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Գրանցման / Մուտքի պատուհան */}
      {isAuthModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setIsAuthModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900">
                {authMode === "register"
                  ? "Գրանցում հայտարարության համար"
                  : "Մուտք համակարգ"}
              </h3>
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
              {authMode === "register"
                ? "Հայտարարություն տեղադրելու համար խնդրում ենք գրանցվել ձեր էլ. փոստով և հեռախոսահամարով։"
                : "Մուտք գործեք ձեր էլ. փոստով և գաղտնաբառով։"}
            </p>

            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg mb-4">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Էլ. փոստ (Email) *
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

              {authMode === "register" && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Հեռախոսահամար *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+374 99 123456"
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Գաղտնաբառ (առնվազն 6 նիշ) *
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
                  ? "Խնդրում ենք սպասել..."
                  : authMode === "register"
                  ? "Գրանցվել և շարունակել"
                  : "Մուտք գործել"}
              </button>
            </form>

            <div className="mt-4 text-center text-xs text-slate-600">
              {authMode === "register" ? (
                <>
                  Արդեն ունե՞ք հաշիվ։{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setAuthError("");
                    }}
                    className="text-blue-600 font-semibold hover:underline cursor-pointer"
                  >
                    Մուտք գործել
                  </button>
                </>
              ) : (
                <>
                  Դեռ գրանցվա՞ծ չեք։{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setAuthError("");
                    }}
                    className="text-blue-600 font-semibold hover:underline cursor-pointer"
                  >
                    Գրանցվել
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Նոր հայտարարության պատուհան՝ Խելացի Մակնիշ/Մոդել ընտրությամբ */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => {
            setShowMakeDropdown(false);
            setShowModelDropdown(false);
            setIsAddModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl my-8"
            onClick={(e) => {
              e.stopPropagation();
              setShowMakeDropdown(false);
              setShowModelDropdown(false);
            }}
          >
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-xl font-bold text-slate-900">
                Նոր հայտարարություն
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCar} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-2 gap-3">
                {/* Մակնիշ՝ Autocomplete ցանկով */}
                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="block font-medium text-slate-700 mb-1">
                    Մակնիշ *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    placeholder="Գրեք կամ ընտրեք..."
                    value={make}
                    onFocus={() => {
                      setShowMakeDropdown(true);
                      setShowModelDropdown(false);
                    }}
                    onChange={(e) => {
                      setMake(e.target.value);
                      setModel("");
                      setShowMakeDropdown(true);
                    }}
                    className={`w-full border rounded-lg px-3 py-2 focus:outline-none ${
                      make && !isExactMakeSelected
                        ? "border-amber-400 focus:border-amber-500"
                        : "border-slate-300 focus:border-blue-500"
                    }`}
                  />
                  {showMakeDropdown && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-50">
                      {filteredMakeSuggestions.length > 0 ? (
                        filteredMakeSuggestions.map((m) => (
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
                        ))
                      ) : (
                        <div className="px-3 py-2 text-xs text-slate-400">
                          Նման մակնիշ չգտնվեց
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Մոդել՝ Autocomplete ցանկով */}
                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <label className="block font-medium text-slate-700 mb-1">
                    Մոդել *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="off"
                    disabled={!isExactMakeSelected}
                    placeholder={
                      isExactMakeSelected
                        ? "Գրեք կամ ընտրեք..."
                        : "Նախ ընտրեք մակնիշը"
                    }
                    value={model}
                    onFocus={() => {
                      if (isExactMakeSelected) {
                        setShowModelDropdown(true);
                        setShowMakeDropdown(false);
                      }
                    }}
                    onChange={(e) => {
                      setModel(e.target.value);
                      setShowModelDropdown(true);
                    }}
                    className="w-full border border-slate-300 disabled:bg-slate-100 disabled:text-slate-400 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                  {showModelDropdown && isExactMakeSelected && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-50">
                      {filteredModelSuggestions.length > 0 ? (
                        filteredModelSuggestions.map((mod) => (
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
                        ))
                      ) : (
                        <div className="px-3 py-2 text-xs text-slate-400">
                          Նման մոդել չգտնվեց
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Տարեթիվ *
                  </label>
                  <input
                    type="number"
                    required
                    min={1950}
                    max={2027}
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Գին ($) *
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="օր.՝ 15000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Վազք (կմ)
                  </label>
                  <input
                    type="number"
                    placeholder="օր.՝ 85000"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Վայր
                  </label>
                  <input
                    type="text"
                    placeholder="Երևան"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Վառելիք
                  </label>
                  <select
                    value={fuel}
                    onChange={(e) => setFuel(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="Բենզին">Բենզին</option>
                    <option value="Դիզել">Դիզել</option>
                    <option value="Հիբրիդ">Հիբրիդ</option>
                    <option value="Էլեկտրական">Էլեկտրական</option>
                    <option value="Գազ">Գազ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Փոխանցման տուփ
                  </label>
                  <select
                    value={transmission}
                    onChange={(e) => setTransmission(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="Ավտոմատ">Ավտոմատ</option>
                    <option value="Մեխանիկական">Մեխանիկական</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Թափք
                  </label>
                  <select
                    value={bodyType}
                    onChange={(e) => setBodyType(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                  >
                    <option value="Սեդան">Սեդան</option>
                    <option value="Ամենագնաց">Ամենագնաց</option>
                    <option value="Հեթչբեք">Հեթչբեք</option>
                    <option value="Կուպե">Կուպե</option>
                    <option value="Մինիվեն">Մինիվեն</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Ղեկը
                  </label>
                  <select
                    value={steering}
                    onChange={(e) => setSteering(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 focus:outline-none focus:border-blue-500 bg-white text-xs sm:text-sm"
                  >
                    <option value="Ձախ">Ձախ</option>
                    <option value="Աջ">Աջ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Մաքսազերծված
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    VIN կոդ
                  </label>
                  <input
                    type="text"
                    maxLength={17}
                    placeholder="օր.՝ 1HGCM82633A..."
                    value={vin}
                    onChange={(e) => setVin(e.target.value.toUpperCase())}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono uppercase focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Հեռախոսահամար *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+374 99 123456"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Լուսանկար
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Նկարագրություն
                </label>
                <textarea
                  rows={3}
                  placeholder="Լրացուցիչ տեղեկություններ մեքենայի վիճակի մասին..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
              >
                {submitting ? "Պահպանվում է..." : "Հրապարակել հայտարարությունը"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}