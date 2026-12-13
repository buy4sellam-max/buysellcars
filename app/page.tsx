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
}

export default function Home() {
const [cars, setCars] = useState<Car[]>([]);
const [loading, setLoading] = useState(true);
const [searchQuery, setSearchQuery] = useState("");
const [selectedMake, setSelectedMake] = useState("Բոլոր մակնիշները");
const [selectedCar, setSelectedCar] = useState<Car | null>(null);
const [isAddModalOpen, setIsAddModalOpen] = useState(false);
const [submitting, setSubmitting] = useState(false);

const [user, setUser] = useState<User | null>(null);
const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
const [authMode, setAuthMode] = useState<"login" | "register">("register");
const [authEmail, setAuthEmail] = useState("");
const [authPassword, setAuthPassword] = useState("");
const [authPhone, setAuthPhone] = useState("");
const [authLoading, setAuthLoading] = useState(false);
const [authError, setAuthError] = useState("");

const [make, setMake] = useState("");
const [model, setModel] = useState("");
const [year, setYear] = useState(2020);
const [price, setPrice] = useState("");
const [mileage, setMileage] = useState("");
const [fuel, setFuel] = useState("Բենզին");
const [transmission, setTransmission] = useState("Ավտոմատ");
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
setIsAddModalOpen(true);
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
};

const makes = useMemo(() => {
const uniqueMakes = Array.from(new Set(cars.map((car) => car.make)));
return ["Բոլոր մակնիշները", ...uniqueMakes];
}, [cars]);

const filteredCars = useMemo(() => {
return cars.filter((car) => {
const matchesSearch =
car.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
car.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
(car.vin && car.vin.toLowerCase().includes(searchQuery.toLowerCase()));
const matchesMake =
selectedMake === "Բոլոր մակնիշները" || car.make === selectedMake;
return matchesSearch && matchesMake;
});
}, [cars, searchQuery, selectedMake]);

const handleAddCar = async (e: React.FormEvent) => {
e.preventDefault();
if (!user) {
setIsAddModalOpen(false);
setIsAuthModalOpen(true);
return;
}
if (!make || !model || !price) return;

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
make: make.trim(),
model: model.trim(),
year: Number(year),
price: Number(price),
mileage: Number(mileage) || 0,
fuel,
transmission,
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

return (
<div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
<header className="bg-white border-b border-slate-200 sticky top-0 z-30">
<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
<div className="flex items-center gap-2 shrink-0">
<div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
BS
</div>
<span className="text-xl font-bold tracking-tight text-slate-900">
BuySell<span className="text-blue-600">Cars</span>
</span>
</div>

<div className="flex items-center gap-2 sm:gap-3">
{user ? (
<div className="flex items-center gap-2">
<span className="hidden md:inline text-xs text-slate-500 max-w-[140px] truncate">
{user.email}
</span>
<button
onClick={handleLogout}
className="text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 font-medium px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer"
>
Դուրս գալ
</button>
</div>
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

<section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-14 px-4">
<div className="max-w-4xl mx-auto text-center">
<h1 className="text-3xl sm:text-4xl font-extrabold mb-3">
Գտիր քո երազանքի ավտոմեքենան
</h1>
<p className="text-slate-300 text-sm sm:text-base mb-8">
Ավտոմեքենաների արագ և ապահով առքուվաճառքի հարթակ Հայաստանում
</p>

<div className="bg-white p-2 rounded-xl shadow-lg flex flex-col sm:flex-row gap-2">
<input
type="text"
placeholder="Որոնել ըստ մակնիշի, մոդելի կամ VIN կոդի..."
value={searchQuery}
onChange={(e) => setSearchQuery(e.target.value)}
className="flex-1 px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none text-sm rounded-lg"
/>
<select
value={selectedMake}
onChange={(e) => setSelectedMake(e.target.value)}
className="px-4 py-2.5 text-slate-700 bg-slate-100 rounded-lg text-sm font-medium focus:outline-none cursor-pointer"
>
{makes.map((m) => (
<option key={m} value={m}>
{m}
</option>
))}
</select>
</div>
</div>
</section>

<main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
<div className="flex items-center justify-between mb-6">
<h2 className="text-xl font-bold text-slate-800">
Թարմ հայտարարություններ ({filteredCars.length})
</h2>
</div>

{loading ? (
<div className="text-center py-20 text-slate-500">
Բեռնվում են հայտարարությունները...
</div>
) : filteredCars.length === 0 ? (
<div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
<p className="text-slate-600 font-medium text-lg mb-2">
Դեռևս հայտարարություններ չկան
</p>
<p className="text-slate-400 text-sm mb-6">
Եղիր առաջինը, ով կտեղադրի իր ավտոմեքենայի հայտարարությունը
</p>
<button
onClick={handleOpenAddModal}
className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition cursor-pointer"
>
+ Ավելացնել հայտարարություն
</button>
</div>
) : (
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
{filteredCars.map((car) => (
<div
key={car.id}
className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
>
<div className="relative h-48 bg-slate-200">
<img
src={car.image_url}
alt={`${car.make} ${car.model}`}
className="w-full h-full object-cover"
/>
<span className="absolute top-3 right-3 bg-slate-900/80 text-white text-xs font-semibold px-2.5 py-1 rounded-md">
{car.year} թ.
</span>
</div>

<div className="p-4 flex-1 flex flex-col justify-between">
<div>
<h3 className="font-bold text-base text-slate-900 mb-1">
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
<span>Շարժիչը՝</span>
<span className="font-medium text-slate-700">
{car.fuel}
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

<button
onClick={() => setSelectedCar(car)}
className="mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 rounded-lg text-xs transition cursor-pointer"
>
Դիտել մանրամասները
</button>
</div>
</div>
))}
</div>
)}
</main>

{selectedCar && (
<div
className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
onClick={() => setSelectedCar(null)}
>
<div
className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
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

{isAddModalOpen && (
<div
className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
onClick={() => setIsAddModalOpen(false)}
>
<div
className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl my-8"
onClick={(e) => e.stopPropagation()}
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
<div>
<label className="block font-medium text-slate-700 mb-1">
Մակնիշ *
</label>
<input
type="text"
required
placeholder="օր.՝ Toyota"
value={make}
onChange={(e) => setMake(e.target.value)}
className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
/>
</div>
<div>
<label className="block font-medium text-slate-700 mb-1">
Մոդել *
</label>
<input
type="text"
required
placeholder="օր.՝ Camry"
value={model}
onChange={(e) => setModel(e.target.value)}
className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
/>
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
