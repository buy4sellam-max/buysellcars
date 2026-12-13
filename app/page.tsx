"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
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
  images?: string[];
  description: string;
  phone: string;
  has_whatsapp?: boolean;
  has_viber?: boolean;
  vin?: string;
  user_id?: string;
  body_type?: string;
  steering?: string;
  customs_cleared?: boolean;
  seller_name?: string;
  seller_avatar?: string;
}

type AdPlacement = "top" | "feed" | "left" | "right";

interface AdBanner {
  id: number;
  created_at?: string;
  title: string;
  subtitle?: string;
  phone?: string;
  image_url?: string;
  link_url?: string;
  placement: AdPlacement;
  is_active: boolean;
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
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("374")) {
    digits = digits.slice(3);
  }
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, 8);
  return `+374${digits}`;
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
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);

  // Ads states
  const [ads, setAds] = useState<AdBanner[]>([]);
  const [isAdsModalOpen, setIsAdsModalOpen] = useState(false);
  const [adTitle, setAdTitle] = useState("");
  const [adSubtitle, setAdSubtitle] = useState("");
  const [adPhone, setAdPhone] = useState("+374");
  const [adLink, setAdLink] = useState("");
  const [adPlacement, setAdPlacement] = useState<AdPlacement>("top");
  const [adImageFile, setAdImageFile] = useState<File | null>(null);
  const [adSaving, setAdSaving] = useState(false);

  // Chat / Messaging states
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

  // View mode
  const [viewMode, setViewMode] = useState<"all" | "my" | "favorites" | "seller">("all");
  const [selectedSeller, setSelectedSeller] = useState<SellerFilter | null>(null);

  // Favorites
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [pendingFavoriteCarId, setPendingFavoriteCarId] = useState<number | null>(null);

  // Card carousel indexes
  const [cardImageIndexes, setCardImageIndexes] = useState<Record<number, number>>({});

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

  // Car Details Modal, Active Gallery Slide & Fullscreen Zoom Lightbox
  const [selectedCar, setSelectedCar] = useState<Car | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  // Add / Edit Car Modal states
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<Car | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Auth states
  const [user, setUser] = useState<User | null>(null);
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

  // Edit Profile Modal states
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("+374");
  const [profileHasWhatsapp, setProfileHasWhatsapp] = useState(false);
  const [profileHasViber, setProfileHasViber] = useState(false);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState("");
  const [profileAvatarFile, setProfileAvatarFile] = useState<File | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");

  // Car Form states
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
  const [phone, setPhone] = useState("+374");
  const [hasWhatsapp, setHasWhatsapp] = useState(false);
  const [hasViber, setHasViber] = useState(false);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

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
    const clean = formatArmenianPhoneInput(rawPhone);
    if (!isValidArmenianPhone(clean)) return false;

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
        : `Հայտարարություն #${msg.car_id}`;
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
      alert("Գովազդատուի հեռախոսահամարը պետք է լինի +374XXXXXXXX ձևաչափով (օր.՝ +37433412444)");
      return;
    }

    setAdSaving(true);
    try {
      let uploadedUrl = "";
      if (adImageFile) {
        uploadedUrl = await uploadSingleImage(adImageFile, "ad");
      }

      const { error } = await supabase.from("ads").insert([
        {
          title: adTitle.trim(),
          subtitle: adSubtitle.trim(),
          phone: cleanAdPhone,
          link_url: adLink.trim(),
          placement: adPlacement,
          image_url: uploadedUrl,
          is_active: true,
        },
      ]);

      if (error) throw error;

      setAdTitle("");
      setAdSubtitle("");
      setAdPhone("+374");
      setAdLink("");
      setAdImageFile(null);
      await fetchAds();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Սխալ գովազդն ավելացնելիս";
      alert(msg);
    } finally {
      setAdSaving(false);
    }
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

  const activeTopAd = useMemo(
    () => ads.find((a) => a.is_active && a.placement === "top"),
    [ads]
  );

  const activeFeedAd = useMemo(
    () => ads.find((a) => a.is_active && a.placement === "feed"),
    [ads]
  );

  const activeLeftAd = useMemo(
    () => ads.find((a) => a.is_active && a.placement === "left"),
    [ads]
  );

  const activeRightAd = useMemo(
    () => ads.find((a) => a.is_active && a.placement === "right"),
    [ads]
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
    setProfilePhone(
      user.user_metadata?.phone
        ? formatArmenianPhoneInput(user.user_metadata.phone)
        : "+374"
    );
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

    const formattedPhone = formatArmenianPhoneInput(profilePhone);
    if (!isValidArmenianPhone(formattedPhone)) {
      setProfileError(
        "Հեռախոսահամարը պետք է լինի խիստ +374XXXXXXXX ձևաչափով (օր.՝ +37433412444)"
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

  const resetFormFields = () => {
    setEditingCar(null);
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
    setExistingImages([]);
    setImageFiles([]);
    setPhone(
      user?.user_metadata?.phone
        ? formatArmenianPhoneInput(user.user_metadata.phone)
        : "+374"
    );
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
      setAuthPhone("+374");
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
    setMake(car.make);
    setModel(car.model);
    setYear(car.year);
    setPrice(String(car.price));
    setMileage(car.mileage ? String(car.mileage) : "");
    setFuel(car.fuel || "Բենզին");
    setTransmission(car.transmission || "Ավտոմատ");
    setBodyType(car.body_type || "Սեդան");
    setSteering(car.steering || "Ձախ");
    setCustomsCleared(car.customs_cleared !== false);
    setLocation(car.location || "Երևան");
    setVin(car.vin || "");
    setDescription(car.description || "");
    setPhone(
      formatArmenianPhoneInput(user?.user_metadata?.phone || car.phone || "+374")
    );
    setHasWhatsapp(Boolean(car.has_whatsapp));
    setHasViber(Boolean(car.has_viber));
    setExistingImages(getCarImages(car));
    setImageFiles([]);
    setIsFormModalOpen(true);
  };

  const handleOpenCarDetails = (car: Car) => {
    setSelectedCar(car);
    setActiveImageIndex(cardImageIndexes[car.id] || 0);
    setIsLightboxOpen(false);
    setIsZoomed(false);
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
        const formattedPhone = formatArmenianPhoneInput(authPhone);
        if (!isValidArmenianPhone(formattedPhone)) {
          throw new Error(
            "Հեռախոսահամարը պետք է լինի խիստ +374XXXXXXXX ձևաչափով (օր.՝ +37433412444)"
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

  const allValidMakes = useMemo(() => {
    return Object.keys(CAR_MODELS_BY_MAKE).sort((a, b) => a.localeCompare(b));
  }, []);

  const makes = useMemo(() => {
    return ["Բոլոր մակնիշները", ...allValidMakes];
  }, [allValidMakes]);

  const filteredMakeSuggestions = useMemo(() => {
    const query = make.trim().toLowerCase();
    if (!query) return allValidMakes;
    return allValidMakes.filter((m) => m.toLowerCase().startsWith(query));
  }, [make, allValidMakes]);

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

      if (viewMode === "favorites") {
        if (!user || !favoriteIds.includes(car.id)) return false;
      }

      if (viewMode === "seller" && selectedSeller) {
        if (!isSameSeller(car, selectedSeller)) return false;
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
    favoriteIds,
    selectedSeller,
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

    const verifiedPhone = formatArmenianPhoneInput(
      user.user_metadata?.phone || phone
    );
    if (!isValidArmenianPhone(verifiedPhone)) {
      alert(
        "Հեռախոսահամարը պետք է լինի խիստ +374XXXXXXXX ձևաչափով (օր.՝ +37433412444)։ Թարմացրեք այն Պրոֆիլի կարգավորումներից։"
      );
      return;
    }

    if (!price) return;

    setSubmitting(true);

    try {
      const uploadedUrls: string[] = [];

      if (imageFiles.length > 0) {
        for (const file of imageFiles) {
          const url = await uploadSingleImage(file, "car");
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

      const carPayload = {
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
        image_url: mainImageUrl,
        images: finalImages,
        description: description.trim(),
        phone: verifiedPhone,
        has_whatsapp: hasWhatsapp,
        has_viber: hasViber,
        seller_name: currentUserName,
        seller_avatar: currentUserAvatar,
      };

      if (editingCar) {
        const { error: updateError } = await supabase
          .from("cars")
          .update(carPayload)
          .eq("id", editingCar.id);

        if (updateError) {
          throw new Error("Թարմացնելու սխալ: " + updateError.message);
        }
      } else {
        const { error: insertError } = await supabase
          .from("cars")
          .insert([{ ...carPayload, user_id: user.id }]);

        if (insertError) {
          throw new Error("Բազայում պահպանելու սխալ: " + insertError.message);
        }
      }

      resetFormFields();
      setIsFormModalOpen(false);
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

  const selectedCarImages = selectedCar ? getCarImages(selectedCar) : [];

  const currentUserDisplayName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Իմ էջը";
  const currentUserAvatar = user?.user_metadata?.avatar_url || "";
  const isUserVerified = Boolean(user?.email_confirmed_at);

  const renderHorizontalAdSlot = (
    ad: AdBanner | undefined,
    placement: "top" | "feed",
    slotLabel: string
  ) => {
    if (ad) {
      const { displayPhone, telHref, externalUrl } = extractAdContact(ad);

      return (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition">
          <span className="absolute top-2.5 right-2.5 bg-black/70 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-md z-10">
            Գովազդ
          </span>

          {ad.image_url ? (
            <div>
              <div className="relative bg-slate-900 overflow-hidden flex justify-center items-center h-44 sm:h-56">
                <img
                  src={ad.image_url}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-55 scale-125 pointer-events-none"
                />
                {externalUrl ? (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative z-10 h-full flex items-center justify-center"
                  >
                    <img
                      src={ad.image_url}
                      alt={ad.title}
                      className="h-full w-auto max-w-full object-contain hover:scale-[1.02] transition"
                    />
                  </a>
                ) : (
                  <img
                    src={ad.image_url}
                    alt={ad.title}
                    className="relative z-10 h-full w-auto max-w-full object-contain"
                  />
                )}
              </div>

              <div className="bg-slate-900 text-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="font-bold text-sm sm:text-base truncate">
                    {ad.title}
                  </p>
                  {ad.subtitle && (
                    <p className="text-xs text-slate-300 truncate">
                      {ad.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {displayPhone && (
                    <a
                      href={telHref}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5"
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
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-lg transition"
                    >
                      Անցնել կայք →
                    </a>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-base sm:text-lg">{ad.title}</h4>
                {ad.subtitle && (
                  <p className="text-blue-100 text-xs sm:text-sm mt-0.5">
                    {ad.subtitle}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {displayPhone && (
                  <a
                    href={telHref}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition"
                  >
                    📞 {displayPhone}
                  </a>
                )}
                {externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white text-blue-700 font-bold text-xs sm:text-sm px-4 py-2 rounded-xl transition"
                  >
                    Անցնել կայք →
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white/90 p-3.5 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg shrink-0 font-bold">
            📢
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold text-slate-800">
              Այստեղ կարող է լինել ձեր գովազդը ({slotLabel})
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Տեղադրեք ձեր բիզնեսի գովազդը՝ զանգահարելով կամ գրելով մեզ
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdPlacement(placement);
                setIsAdsModalOpen(true);
              }}
              className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-xl transition cursor-pointer"
            >
              + Տեղադրել
            </button>
          )}
          <a
            href={`tel:${ADMIN_PHONE}`}
            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold px-3 py-2 rounded-xl transition whitespace-nowrap"
          >
            📞 {ADMIN_PHONE_DISPLAY}
          </a>
          <a
            href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
              "Գովազդի տեղադրում BuySellCars կայքում"
            )}`}
            className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold px-3 py-2 rounded-xl transition whitespace-nowrap"
          >
            ✉️ {ADMIN_EMAIL}
          </a>
        </div>
      </div>
    );
  };

  const renderSideAdSlot = (
    ad: AdBanner | undefined,
    placement: "left" | "right",
    sideLabel: string
  ) => {
    if (ad) {
      const { displayPhone, telHref, externalUrl } = extractAdContact(ad);

      return (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition">
          <span className="absolute top-2 right-2 bg-black/65 text-white text-[10px] font-semibold px-2 py-0.5 rounded z-10">
            Գովազդ
          </span>
          {ad.image_url ? (
            <div>
              {externalUrl ? (
                <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                  <img
                    src={ad.image_url}
                    alt={ad.title}
                    className="w-full h-64 object-cover"
                  />
                </a>
              ) : (
                <img
                  src={ad.image_url}
                  alt={ad.title}
                  className="w-full h-64 object-cover"
                />
              )}
              <div className="p-3.5 bg-white space-y-2">
                <p className="font-bold text-sm text-slate-900 line-clamp-2">
                  {ad.title}
                </p>
                {ad.subtitle && (
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {ad.subtitle}
                  </p>
                )}
                {displayPhone && (
                  <a
                    href={telHref}
                    className="block text-center text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg transition"
                  >
                    📞 {displayPhone}
                  </a>
                )}
                {externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition"
                  >
                    Անցնել կայք →
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-b from-blue-600 to-indigo-800 text-white p-5 flex flex-col justify-between min-h-[340px]">
              <div>
                <span className="inline-block bg-white/20 text-[10px] font-bold px-2 py-0.5 rounded mb-3">
                  ԳՈՎԱԶԴ
                </span>
                <h4 className="font-bold text-lg leading-snug">{ad.title}</h4>
                {ad.subtitle && (
                  <p className="text-blue-100 text-xs mt-2 leading-relaxed">
                    {ad.subtitle}
                  </p>
                )}
              </div>
              <div className="space-y-2 mt-4">
                {displayPhone && (
                  <a
                    href={telHref}
                    className="block text-center bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-2.5 rounded-xl"
                  >
                    📞 {displayPhone}
                  </a>
                )}
                {externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-center bg-white text-blue-700 font-bold text-xs py-2.5 rounded-xl"
                  >
                    Անցնել կայք →
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white/95 p-4 flex flex-col justify-between min-h-[360px] text-center shadow-sm">
        <div>
          <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center text-xl mx-auto mb-3">
            📢
          </div>
          <p className="text-sm font-bold text-slate-800 leading-snug">
            Այստեղ կարող է լինել ձեր գովազդը
          </p>
          <span className="inline-block text-[10px] font-semibold text-slate-400 uppercase mt-1">
            ({sideLabel})
          </span>
          <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">
            Ավտոսերվիս, ԱՊՊԱ, ավտոպահեստամասեր կամ ավտոսրահ
          </p>
        </div>

        <div className="space-y-2 mt-4 pt-3 border-t border-slate-100">
          <a
            href={`tel:${ADMIN_PHONE}`}
            className="block w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-2.5 rounded-xl transition"
          >
            📞 {ADMIN_PHONE_DISPLAY}
          </a>
          <a
            href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
              `Գովազդի տեղադրում (${sideLabel})`
            )}`}
            className="block w-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-semibold py-2 px-2 rounded-xl transition truncate"
            title={ADMIN_EMAIL}
          >
            ✉️ Գրել Email-ին
          </a>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setAdPlacement(placement);
                setIsAdsModalOpen(true);
              }}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold py-1.5 rounded-xl transition cursor-pointer"
            >
              + Տեղադրել գովազդ
            </button>
          )}
        </div>
      </div>
    );
  };

  const activeThreadObj =
    conversationThreads.find((t) => t.key === activeThreadKey) || draftThread;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 w-full">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <button
            onClick={() => {
              setSelectedSeller(null);
              setViewMode("all");
            }}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-base sm:text-lg">
              BS
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              BuySell<span className="text-blue-600">Cars</span>
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsAdsModalOpen(true)}
                className="bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-semibold px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap flex items-center gap-1"
                title="Կառավարել կայքի գովազդները"
              >
                <span>📢</span>
                <span className="hidden md:inline">Գովազդներ</span>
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
                title="Նամակներ"
              >
                <span>💬</span>
                <span className="hidden md:inline">Նամակներ</span>
                {totalUnreadMessages > 0 && (
                  <span className="bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                    {totalUnreadMessages}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={handleOpenFavoritesTab}
              className={`font-medium px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                viewMode === "favorites"
                  ? "bg-rose-50 text-rose-600 border border-rose-200"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700"
              }`}
              title="Ընտրյալներ"
            >
              <span className="text-rose-500">♥</span>
              <span className="hidden md:inline">Ընտրյալներ</span>
              {user && <span>({activeFavoritesCount})</span>}
            </button>

            {user ? (
              <>
                <button
                  onClick={() => {
                    setSelectedSeller(null);
                    setViewMode(viewMode === "my" ? "all" : "my");
                  }}
                  className={`font-medium px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm transition cursor-pointer whitespace-nowrap flex items-center gap-2 ${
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
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold">
                    {currentUserDisplayName}
                  </h1>
                  {isUserVerified && (
                    <span className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      ✓ Հաստատված էջ
                    </span>
                  )}
                  <span className="bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs px-2.5 py-0.5 rounded-full">
                    {myCarsCount} հայտարարություն
                  </span>
                </div>
                <p className="text-slate-300 text-xs sm:text-sm mt-1">
                  {user.email}
                  {user.user_metadata?.phone &&
                    ` • ${user.user_metadata.phone}`}
                  {user.user_metadata?.has_whatsapp && " • WhatsApp"}
                  {user.user_metadata?.has_viber && " • Viber"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenProfileSettings}
                className="bg-white text-slate-900 hover:bg-slate-100 font-semibold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer shadow"
              >
                ⚙️ Կարգավորել պրոֆիլը (Անուն / Նկար / Մեսենջերներ)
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
                  {selectedSeller.userId && (
                    <span className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs px-2.5 py-0.5 rounded-full">
                      ✓ Հաստատված վաճառող
                    </span>
                  )}
                  <span className="bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs px-2.5 py-0.5 rounded-full">
                    {filteredCars.length} հայտարարություն
                  </span>
                </div>
                <p className="text-slate-300 text-sm mt-1">
                  Հեռախոս՝{" "}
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
                Զանգահարել վաճառողին
              </a>
              <button
                onClick={() => {
                  setSelectedSeller(null);
                  setViewMode("all");
                }}
                className="bg-white/10 hover:bg-white/20 text-white font-medium px-4 py-2.5 rounded-xl text-xs sm:text-sm transition cursor-pointer"
              >
                ← Բոլոր հայտարարությունները
              </button>
            </div>
          </div>
        </section>
      )}

      {viewMode === "all" && (
        <section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-10 px-3 sm:px-4 w-full">
          <div className="max-w-6xl mx-auto text-center">
            <h1 className="text-2xl sm:text-4xl font-extrabold mb-2">
              Ավտոմեքենաների առքուվաճառք Հայաստանում
            </h1>
            <p className="text-slate-300 text-xs sm:text-base mb-6">
              Գտիր քո մեքենան ըստ մակնիշի, մոդելի, գնի և տեխնիկական տվյալների
            </p>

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

      {/* Հիմնական բովանդակություն՝ Ձախ գովազդ + Կենտրոնական բլոկ + Աջ գովազդ */}
      <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-6 flex-1 w-full flex items-start gap-5">
        <aside className="hidden xl:block w-60 2xl:w-72 shrink-0 sticky top-20">
          {renderSideAdSlot(activeLeftAd, "left", "Ձախ կողմի բաններ")}
        </aside>

        <main className="flex-1 min-w-0">
          {/* Վերևի հորիզոնական գովազդային բաններ՝ ճիշտ հայտարարությունների լայնությամբ */}
          <div className="mb-6">
            {renderHorizontalAdSlot(activeTopAd, "top", "Վերևի բաններ")}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-slate-800">
                {viewMode === "my"
                  ? `Իմ հայտարարությունները (${filteredCars.length})`
                  : viewMode === "favorites"
                  ? `Ընտրյալ մեքենաներ (${filteredCars.length})`
                  : viewMode === "seller"
                  ? `Վաճառողի հայտարարությունները (${filteredCars.length})`
                  : `Հայտարարություններ (${filteredCars.length})`}
              </h2>
              {viewMode !== "all" && (
                <button
                  onClick={() => {
                    setSelectedSeller(null);
                    setViewMode("all");
                  }}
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
                  : viewMode === "favorites"
                  ? "Ընտրյալների ցանկը դատարկ է"
                  : "Այս պահանջներին համապատասխան մեքենաներ չգտնվեցին"}
              </p>
              <p className="text-slate-400 text-xs sm:text-sm mb-6">
                {viewMode === "my"
                  ? "Տեղադրեք ձեր առաջին ավտոմեքենայի հայտարարությունը հիմա"
                  : viewMode === "favorites"
                  ? "Սեղմեք մեքենաների քարտերի վրայի սրտիկի (♥) վրա՝ դրանք այստեղ պահելու համար"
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
                {viewMode === "favorites" || viewMode === "seller" ? (
                  <button
                    onClick={() => {
                      setSelectedSeller(null);
                      setViewMode("all");
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
                  >
                    Դիտել բոլոր մեքենաները
                  </button>
                ) : (
                  <button
                    onClick={handleOpenAddModal}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-lg text-xs sm:text-sm transition cursor-pointer"
                  >
                    + Ավելացնել հայտարարություն
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCars.map((car, index) => {
                const isOwner = user && car.user_id === user.id;
                const isFav = Boolean(user) && favoriteIds.includes(car.id);
                const carImgs = getCarImages(car);
                const currentSlide = cardImageIndexes[car.id] || 0;
                const sellerCount = getSellerCarsCount(car);
                const sellerName = getSellerDisplayName(car);

                return (
                  <React.Fragment key={car.id}>
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
                      <div
                        className="relative h-48 bg-slate-200 cursor-pointer group select-none"
                        onClick={() => handleOpenCarDetails(car)}
                      >
                        <img
                          src={carImgs[currentSlide] || carImgs[0]}
                          alt={`${car.make} ${car.model}`}
                          className="w-full h-full object-cover"
                        />

                        <button
                          type="button"
                          onClick={(e) => toggleFavorite(e, car.id)}
                          className={`absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center shadow transition cursor-pointer z-10 ${
                            isFav
                              ? "bg-rose-500 text-white"
                              : "bg-white/90 hover:bg-white text-slate-600 hover:text-rose-500"
                          }`}
                          title={
                            isFav ? "Հեռացնել ընտրյալներից" : "Ավելացնել ընտրյալներ"
                          }
                        >
                          ♥
                        </button>

                        <span className="absolute top-3 right-3 bg-slate-900/80 text-white text-xs font-semibold px-2.5 py-1 rounded-md z-10">
                          {car.year} թ.
                        </span>

                        {carImgs.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={(e) =>
                                handleCardSlide(e, car.id, carImgs.length, "prev")
                              }
                              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/85 text-white w-7 h-7 rounded-full flex items-center justify-center font-bold text-base cursor-pointer z-10 shadow"
                              title="Նախորդ նկարը"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              onClick={(e) =>
                                handleCardSlide(e, car.id, carImgs.length, "next")
                              }
                              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/85 text-white w-7 h-7 rounded-full flex items-center justify-center font-bold text-base cursor-pointer z-10 shadow"
                              title="Հաջորդ նկարը"
                            >
                              ›
                            </button>
                            <span className="absolute bottom-2.5 right-2.5 bg-black/75 text-white text-[11px] font-medium px-2 py-0.5 rounded-md z-10">
                              {currentSlide + 1}/{carImgs.length}
                            </span>
                          </>
                        )}

                        {car.customs_cleared === false && (
                          <span className="absolute bottom-2.5 left-2.5 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded z-10">
                            Մաքսազերծված չէ
                          </span>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h3
                            onClick={() => handleOpenCarDetails(car)}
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
                            onClick={() => handleOpenCarDetails(car)}
                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold py-2 rounded-lg text-xs transition cursor-pointer"
                          >
                            Դիտել մանրամասները
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleOpenSellerPage(e, car)}
                            className="w-full bg-blue-50/80 hover:bg-blue-100 text-blue-700 font-medium py-1.5 px-2.5 rounded-lg text-xs transition cursor-pointer flex items-center justify-between gap-2"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              {car.seller_avatar ? (
                                <img
                                  src={car.seller_avatar}
                                  alt=""
                                  className="w-4 h-4 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center shrink-0">
                                  {getInitials(sellerName)}
                                </span>
                              )}
                              <span className="truncate">{sellerName}</span>
                            </span>
                            <span className="shrink-0 font-semibold">
                              ({sellerCount}) →
                            </span>
                          </button>

                          {isOwner && (
                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                              <button
                                onClick={() => handleOpenEditModal(car)}
                                className="bg-amber-50 hover:bg-amber-100 text-amber-800 font-medium py-1.5 rounded-lg text-xs transition cursor-pointer"
                              >
                                Խմբագրել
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

                    {index === 2 && (
                      <div className="col-span-full">
                        {renderHorizontalAdSlot(
                          activeFeedAd,
                          "feed",
                          "Միջանկյալ բաններ"
                        )}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </main>

        <aside className="hidden xl:block w-60 2xl:w-72 shrink-0 sticky top-20">
          {renderSideAdSlot(activeRightAd, "right", "Աջ կողմի բաններ")}
        </aside>
      </div>

      {/* Կայքի ստորին հատված՝ Կապ մեզ հետ (Footer) */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-12 w-full">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-800">
            {/* Բրենդ և նկարագրություն */}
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
                Ավտոմեքենաների առքուվաճառքի ժամանակակից հարթակ Հայաստանում։
                Տեղադրեք ձեր հայտարարությունը անվճար և գտեք գնորդներ արագ ու հարմար։
              </p>
            </div>

            {/* Արագ անցում */}
            <div>
              <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
                Բաժիններ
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
                    Բոլոր հայտարարությունները
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleOpenAddModal}
                    className="hover:text-white transition cursor-pointer"
                  >
                    + Ավելացնել հայտարարություն
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleOpenFavoritesTab}
                    className="hover:text-white transition cursor-pointer"
                  >
                    Ընտրյալ մեքենաներ
                  </button>
                </li>
              </ul>
            </div>

            {/* Կապ մեզ հետ */}
            <div>
              <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-3">
                Կապ մեզ հետ
              </h4>
              <p className="text-xs text-slate-400 mb-3">
                Հարցերի, առաջարկների կամ կայքում գովազդ տեղադրելու համար կապվեք մեզ հետ՝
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
                  <span>Գրել WhatsApp-ով ({ADMIN_PHONE_DISPLAY})</span>
                </a>

                <a
                  href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
                    "Հարց BuySellCars կայքի վերաբերյալ"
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
            <p>© {new Date().getFullYear()} BuySellCars. Բոլոր իրավունքները պաշտպանված են։</p>
            <p>Ավտոմեքենաների առքուվաճառք Հայաստանում</p>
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
                  Նամակագրություն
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
                    Դուք դեռ չունեք նամակներ։ Բացեք ցանկացած մեքենա և սեղմեք «💬 Գրել կայքում»։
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
                            <p className="text-[11px] text-slate-400 truncate">
                              Նոր զրույց...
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
                      {activeThreadMessages.length === 0 ? (
                        <p className="text-center text-xs text-slate-400 my-8">
                          Գրեք ձեր հարցը վաճառողին ներքևի դաշտում 👇
                        </p>
                      ) : (
                        activeThreadMessages.map((msg) => {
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
                                <span
                                  className={`block text-[10px] mt-1 text-right ${
                                    isMine ? "text-blue-200" : "text-slate-400"
                                  }`}
                                >
                                  {new Date(msg.created_at).toLocaleTimeString(
                                    [],
                                    { hour: "2-digit", minute: "2-digit" }
                                  )}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={chatBottomRef} />
                    </div>

                    <form
                      onSubmit={handleSendMessage}
                      className="p-3 border-t border-slate-200 bg-white flex gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Գրեք ձեր նամակը..."
                        value={newMessageText}
                        onChange={(e) => setNewMessageText(e.target.value)}
                        className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
                      />
                      <button
                        type="submit"
                        disabled={sendingMessage || !newMessageText.trim()}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold px-4 py-2 rounded-xl text-sm transition cursor-pointer"
                      >
                        Ուղարկել
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="my-auto text-center text-xs text-slate-400 p-6">
                    Ընտրեք զրույցը ձախ ցանկից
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
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAdsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900">
                📢 Կայքի գովազդների կառավարում
              </h3>
              <button
                onClick={() => setIsAdsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCreateAd}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-sm mb-5"
            >
              <p className="font-bold text-slate-800">
                + Ավելացնել նոր գովազդային բաններ
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Վերնագիր *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="օր.՝ Մոմերի Աշխարհ"
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Տեղադրման վայր
                  </label>
                  <select
                    value={adPlacement}
                    onChange={(e) =>
                      setAdPlacement(e.target.value as AdPlacement)
                    }
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  >
                    <option value="top">Վերևի բաններ (Top)</option>
                    <option value="left">Ձախ կողմի պատուհան (Left)</option>
                    <option value="right">Աջ կողմի պատուհան (Right)</option>
                    <option value="feed">Հայտարարությունների միջև</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Հեռախոսահամար (+374XXXXXXXX)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="+37433412444"
                    value={adPhone}
                    onChange={(e) =>
                      setAdPhone(formatArmenianPhoneInput(e.target.value))
                    }
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Կայքի / Instagram հղում (ըստ ցանկության)
                  </label>
                  <input
                    type="text"
                    placeholder="օր.՝ instagram.com/..."
                    value={adLink}
                    onChange={(e) => setAdLink(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Կարճ նկարագրություն
                  </label>
                  <input
                    type="text"
                    placeholder="օր.՝ Անվճար առաքում Երևանում"
                    value={adSubtitle}
                    onChange={(e) => setAdSubtitle(e.target.value)}
                    className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Բանների նկար (ըստ ցանկության)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setAdImageFile(e.target.files?.[0] || null)
                    }
                    className="w-full border border-slate-300 bg-white rounded-lg px-2 py-1.5 text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={adSaving}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
              >
                {adSaving ? "Պահպանվում է..." : "Հրապարակել գովազդը"}
              </button>
            </form>

            <div>
              <h4 className="font-bold text-sm text-slate-800 mb-2">
                Տեղադրված գովազդներ ({ads.length})
              </h4>
              {ads.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  Դեռ ավելացված գովազդներ չկան
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {ads.map((ad) => (
                    <div
                      key={ad.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              ad.placement === "top"
                                ? "bg-purple-100 text-purple-700"
                                : ad.placement === "left"
                                ? "bg-amber-100 text-amber-800"
                                : ad.placement === "right"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {ad.placement === "top"
                              ? "Վերև"
                              : ad.placement === "left"
                              ? "Ձախ"
                              : ad.placement === "right"
                              ? "Աջ"
                              : "Միջանկյալ"}
                          </span>
                          <span className="font-bold text-slate-800 truncate">
                            {ad.title}
                          </span>
                        </div>
                        <p className="text-slate-500 truncate mt-0.5">
                          {ad.phone && `📞 ${ad.phone} `}
                          {ad.link_url && `• ${ad.link_url}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleAdStatus(ad)}
                          className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                            ad.is_active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {ad.is_active ? "Ակտիվ" : "Անջատված"}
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
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
            <div className="relative h-64 sm:h-72 bg-slate-900 select-none group">
              <img
                src={selectedCarImages[activeImageIndex] || selectedCarImages[0]}
                alt={`${selectedCar.make} ${selectedCar.model}`}
                onClick={() => {
                  setIsZoomed(false);
                  setIsLightboxOpen(true);
                }}
                className="w-full h-full object-cover cursor-zoom-in"
                title="Սեղմեք՝ նկարը մեծացնելու համար"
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
                title="Բացել ամբողջ էկրանով"
              >
                <span>🔍 Մեծացնել</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCar(null)}
                className="absolute top-3 right-3 bg-white/90 hover:bg-white text-slate-900 w-8 h-8 rounded-full font-bold flex items-center justify-center cursor-pointer shadow z-10"
              >
                ✕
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
                    title="Նախորդ նկարը (←)"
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
                    title="Հաջորդ նկարը (→)"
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
                    className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer ${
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

            <div className="p-6">
              <div className="flex justify-between items-start mb-3">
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
                    <p className="text-xs font-bold text-slate-800 truncate">
                      {getSellerDisplayName(selectedCar)}
                    </p>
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
                  Վաճառողի էջ ({getSellerCarsCount(selectedCar)}) →
                </button>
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
                    <span>Զանգել ({selectedCar.phone})</span>
                  </a>

                  {(!user || selectedCar.user_id !== user.id) && (
                    <button
                      type="button"
                      onClick={() => handleOpenChatWithSeller(selectedCar)}
                      className="bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2.5 px-3 rounded-xl text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>💬</span>
                      <span>Գրել կայքում</span>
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
                    Խմբագրել հայտարարությունը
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
                {isZoomed ? "🔍− Փոքրացնել" : "🔍+ Մոտեցնել (2.2x)"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLightboxOpen(false);
                  setIsZoomed(false);
                }}
                className="bg-white/15 hover:bg-red-600 text-white w-9 h-9 rounded-lg font-bold flex items-center justify-center transition cursor-pointer"
                title="Փակել (Esc)"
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
                  title="Նախորդ նկարը (←)"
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
                  title="Հաջորդ նկարը (→)"
                >
                  ›
                </button>
              </>
            )}
          </div>

          <div
            className="text-center text-[11px] text-slate-400 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            Սեղմեք նկարի վրա՝ մոտեցնելու կամ հեռացնելու համար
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
                    {getInitials(profileName || "Վ")}
                  </div>
                )}

                <div className="flex-1">
                  <label className="block font-medium text-slate-700 mb-1">
                    Պրոֆիլի լուսանկար
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setProfileAvatarFile(e.target.files?.[0] || null)
                    }
                    className="w-full text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Ձեր անունը *
                </label>
                <input
                  type="text"
                  required
                  placeholder="օր.՝ Արամ Սարգսյան"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Հեռախոսահամար (խիստ +374XXXXXXXX ձևաչափով) *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={12}
                  pattern="^\+374[1-9]\d{7}$"
                  title="Մուտքագրեք խիստ +374XXXXXXXX ձևաչափով (օր.՝ +37433412444)"
                  placeholder="+37433412444"
                  value={profilePhone}
                  onChange={(e) =>
                    setProfilePhone(formatArmenianPhoneInput(e.target.value))
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Օրինակ՝ <span className="font-mono font-semibold text-slate-700">+37433412444</span> (առանց բացատների և 0-ի)
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Ո՞ր մեսենջերներն են ակտիվ այս համարի վրա
                </p>
                <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={profileHasWhatsapp}
                    onChange={(e) => setProfileHasWhatsapp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>Այս համարով կա WhatsApp</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={profileHasViber}
                    onChange={(e) => setProfileHasViber(e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                  <span>Այս համարով կա Viber</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl transition cursor-pointer"
              >
                {profileSaving ? "Պահպանվում է..." : "Պահպանել փոփոխությունները"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Գրանցման / Մուտքի / Վերիֆիկացիայի պատուհան */}
      {isAuthModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAuthModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900">
                {verificationSentTo
                  ? "Հաստատեք ձեր էլ. փոստը"
                  : authMode === "register"
                  ? "Գրանցում համակարգում"
                  : "Մուտք համակարգ"}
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
                <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-3xl mx-auto">
                  ✉️
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Մենք հաստատման հղում ենք ուղարկել{" "}
                  <strong className="text-slate-900">
                    {verificationSentTo}
                  </strong>{" "}
                  հասցեին։
                </p>
                <p className="text-xs text-slate-500">
                  Բացեք նամակը (ստուգեք նաև Spam բաժինը), սեղմեք հաստատման
                  հղման վրա, որից հետո կարող եք տեղադրել հայտարարություն։
                </p>

                {authError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg">
                    {authError}
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendingEmail}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-xl text-sm transition cursor-pointer"
                  >
                    {resendingEmail
                      ? "Ուղարկվում է..."
                      : "Կրկին ուղարկել հաստատման նամակը"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationSentTo("");
                      setAuthMode("login");
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-2 rounded-xl text-xs transition cursor-pointer"
                  >
                    Արդեն հաստատել եմ՝ Մուտք գործել
                  </button>
                </div>
              </div>
            ) : (
              <>
                {authReasonMessage && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold p-3 rounded-xl mb-3 flex items-center gap-2">
                    <span className="text-rose-500 text-base">♥</span>
                    <span>{authReasonMessage}</span>
                  </div>
                )}

                <p className="text-xs text-slate-500 mb-4">
                  {authMode === "register"
                    ? "Յուրաքանչյուր էլ. փոստով և հեռախոսահամարով կարելի է բացել միայն մեկ հաշիվ։"
                    : "Մուտք գործեք ձեր էլ. փոստով կամ հեռախոսահամարով և գաղտնաբառով։"}
                </p>

                {authError && (
                  <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg mb-4">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-sm">
                  {authMode === "register" ? (
                    <>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Ձեր անունը *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="օր.՝ Արամ Սարգսյան"
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Պրոֆիլի նկար (ըստ ցանկության)
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            setAuthAvatarFile(e.target.files?.[0] || null)
                          }
                          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
                        />
                      </div>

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

                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Հեռախոսահամար (խիստ +374XXXXXXXX ձևաչափով) *
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          required
                          maxLength={12}
                          pattern="^\+374[1-9]\d{7}$"
                          title="Մուտքագրեք խիստ +374XXXXXXXX ձևաչափով (օր.՝ +37433412444)"
                          placeholder="+37433412444"
                          value={authPhone}
                          onChange={(e) =>
                            setAuthPhone(formatArmenianPhoneInput(e.target.value))
                          }
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono focus:outline-none focus:border-blue-500"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                          Մուտքագրեք միայն <span className="font-mono font-semibold text-slate-700">+37433412444</span> տեսքով (առանց 0-ի և բացատների)
                        </p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                        <p className="text-xs font-semibold text-slate-700">
                          Ո՞ր մեսենջերներն են ակտիվ այս համարի վրա
                        </p>
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-800">
                          <input
                            type="checkbox"
                            checked={authHasWhatsapp}
                            onChange={(e) =>
                              setAuthHasWhatsapp(e.target.checked)
                            }
                            className="w-4 h-4 accent-emerald-600 rounded"
                          />
                          <span>Այս համարով կա WhatsApp</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-800">
                          <input
                            type="checkbox"
                            checked={authHasViber}
                            onChange={(e) => setAuthHasViber(e.target.checked)}
                            className="w-4 h-4 accent-purple-600 rounded"
                          />
                          <span>Այս համարով կա Viber</span>
                        </label>
                      </div>
                    </>
                  ) : (
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Էլ. փոստ կամ հեռախոսահամար *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="example@mail.com կամ +37433412444"
                        value={authLoginIdentifier}
                        onChange={(e) => setAuthLoginIdentifier(e.target.value)}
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
                      ? "Ստուգվում է..."
                      : authMode === "register"
                      ? "Գրանցվել և ստանալ հաստատում"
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
                          setAuthPhone("+374");
                        }}
                        className="text-blue-600 font-semibold hover:underline cursor-pointer"
                      >
                        Գրանցվել
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Նոր հայտարարության կամ Խմբագրման պատուհան */}
      {isFormModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => {
            setShowMakeDropdown(false);
            setShowModelDropdown(false);
            setIsFormModalOpen(false);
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
                {editingCar
                  ? "Խմբագրել հայտարարությունը"
                  : "Նոր հայտարարություն"}
              </h3>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCar} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-2 gap-3">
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
                    Հաստատված համար *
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
                    className="w-full border border-slate-300 bg-slate-100 text-slate-700 rounded-lg px-3 py-2 font-mono focus:outline-none"
                    title="Համարը կարող եք փոխել միայն Պրոֆիլի կարգավորումներից"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-4">
                <span className="text-xs font-semibold text-slate-700">
                  Կապի մեսենջերներ՝
                </span>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={hasWhatsapp}
                    onChange={(e) => setHasWhatsapp(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>WhatsApp</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-800">
                  <input
                    type="checkbox"
                    checked={hasViber}
                    onChange={(e) => setHasViber(e.target.checked)}
                    className="w-4 h-4 accent-purple-600 rounded"
                  />
                  <span>Viber</span>
                </label>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Լուսանկարներ (կարող եք ընտրել մի քանիսը միասին)
                </label>

                {existingImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {existingImages.map((imgUrl, idx) => (
                      <div key={idx} className="relative w-16 h-12">
                        <img
                          src={imgUrl}
                          alt=""
                          className="w-full h-full object-cover rounded-lg border border-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExistingImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute -top-1.5 -right-1.5 bg-red-600 text-white w-4 h-4 rounded-full text-[10px] flex items-center justify-center cursor-pointer shadow"
                          title="Հեռացնել նկարը"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) =>
                    setImageFiles(Array.from(e.target.files || []))
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:bg-blue-50 file:text-blue-700 file:font-medium hover:file:bg-blue-100"
                />
                {imageFiles.length > 0 && (
                  <p className="text-xs text-blue-600 mt-1">
                    Ընտրված է {imageFiles.length} նոր լուսանկար
                  </p>
                )}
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
                {submitting
                  ? "Պահպանվում է..."
                  : editingCar
                  ? "Պահպանել փոփոխությունները"
                  : "Հրապարակել հայտարարությունը"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}