import React, { useState, useCallback, useRef, useEffect } from "react";
import Map, { Marker } from "react-map-gl/maplibre";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Plus,
  X,
  Hospital,
  Utensils,
  Coffee,
  Store,
  Minus,
  Search,
  Map as MapIcon,
  LocateFixed,
  Navigation,
} from "lucide-react";

// Definisi Kategori
const CATEGORIES = {
  RUMAH_SAKIT: {
    id: "rumah_sakit",
    label: "Rumah Sakit",
    icon: Hospital,
    color: "#ef4444",
  },
  MAKANAN: {
    id: "makanan",
    label: "Makanan",
    icon: Utensils,
    color: "#f59e0b",
  },
  MINUMAN: { id: "minuman", label: "Minuman", icon: Coffee, color: "#3b82f6" },
  RESTORAN: {
    id: "restoran",
    label: "Restoran",
    icon: Store,
    color: "#10b981",
  },
};

// URL Basemap: Carto Voyager
const MAP_STYLE =
  "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json";
const MAX_ZOOM = 22;

export default function App() {
  const mapRef = useRef(null);

  const [viewState, setViewState] = useState({
    longitude: 113.8667,
    latitude: -7.0167,
    zoom: 12,
  });

  const [markers, setMarkers] = useState([]);
  const [newMarkerPos, setNewMarkerPos] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [locationName, setLocationName] = useState("");

  const [myLocation, setMyLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const zoomPercentage = Math.round((viewState.zoom / MAX_ZOOM) * 100);

  const handleZoomPercentageChange = (e) => {
    let val = parseInt(e.target.value);
    if (isNaN(val)) return;
    if (val < 0) val = 0;
    if (val > 100) val = 100;

    const newZoom = (val / 100) * MAX_ZOOM;
    setViewState((prev) => ({ ...prev, zoom: newZoom }));
  };

  const goToMyLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { longitude, latitude } = position.coords;
          setMyLocation({ lng: longitude, lat: latitude });
          mapRef.current?.flyTo({
            center: [longitude, latitude],
            zoom: 16,
            duration: 2500,
          });
        },
        (error) => {
          alert("Gagal mendapatkan lokasi. Pastikan izin GPS diberikan.");
        },
      );
    } else {
      alert("Browser Anda tidak mendukung fitur Geolocation.");
    }
  };

  const handleZoomIn = () => mapRef.current?.zoomIn({ duration: 500 });
  const handleZoomOut = () => mapRef.current?.zoomOut({ duration: 500 });

  const handleMapClick = useCallback(
    (event) => {
      if (newMarkerPos) return;
      setNewMarkerPos({ lng: event.lngLat.lng, lat: event.lngLat.lat });
    },
    [newMarkerPos],
  );

  const saveLocation = () => {
    if (!selectedCategory || !locationName) return;
    const newLocation = {
      id: Date.now(),
      lng: newMarkerPos.lng,
      lat: newMarkerPos.lat,
      name: locationName,
      category: selectedCategory,
    };
    setMarkers([...markers, newLocation]);
    setNewMarkerPos(null);
    setSelectedCategory(null);
    setLocationName("");
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      setIsSearching(true);
      const query = searchQuery.toLowerCase();

      const localMatches = markers
        .filter(
          (m) =>
            m.name.toLowerCase().includes(query) ||
            CATEGORIES[m.category].label.toLowerCase().includes(query),
        )
        .map((m) => ({ ...m, source: "local" }));

      try {
        // PERBAIKAN SEARCH: Memprioritaskan lokasi di sekitar pengguna (GPS atau tengah peta)
        const centerLon = myLocation ? myLocation.lng : viewState.longitude;
        const centerLat = myLocation ? myLocation.lat : viewState.latitude;

        // Membentuk bounding box ~50km dari pusat pencarian
        const offset = 0.5;
        const viewbox = `${centerLon - offset},${centerLat + offset},${centerLon + offset},${centerLat - offset}`;

        // Memanggil API dengan parameter viewbox & bounded=0 (Soft boundary)
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=5&countrycodes=id&viewbox=${viewbox}&bounded=0`,
        );
        const data = await response.json();
        const remoteMatches = data.map((d) => ({
          id: d.place_id,
          name: d.display_name,
          lng: parseFloat(d.lon),
          lat: parseFloat(d.lat),
          source: "remote",
          type: d.type,
        }));

        setSearchResults([...localMatches, ...remoteMatches]);
      } catch (error) {
        console.error("Gagal mencari lokasi:", error);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [
    searchQuery,
    markers,
    myLocation,
    viewState.longitude,
    viewState.latitude,
  ]);

  const flyToResult = (lng, lat) => {
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 16, duration: 2000 });
    setSearchResults([]);
    setSearchQuery("");
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Outfit:wght@300;400;600;800&family=Pacifico&display=swap');
        .font-outfit { font-family: 'Outfit', sans-serif; }
        .font-caveat { font-family: 'Caveat', cursive; }
        .font-pacifico { font-family: 'Pacifico', cursive; }
        
        /* Desain Slider Kustom Baru (Tebal & Modern) */
        .custom-slider {
          -webkit-appearance: none;
          background: #cbd5e1; /* Warna track abu-abu terang */
        }
        .custom-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 24px;
          height: 24px;
          background: #4f46e5; /* Indigo */
          border-radius: 50%;
          border: 4px solid #ffffff;
          box-shadow: 0 4px 10px rgba(0,0,0,0.2);
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        .custom-slider::-webkit-slider-thumb:hover {
          transform: scale(1.2);
        }
        .custom-slider::-moz-range-thumb {
          width: 24px;
          height: 24px;
          background: #4f46e5;
          border-radius: 50%;
          border: 4px solid #ffffff;
          box-shadow: 0 4px 10px rgba(0,0,0,0.2);
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        .custom-slider::-moz-range-thumb:hover {
          transform: scale(1.2);
        }
      `}</style>

      <div className="w-full h-screen relative overflow-hidden font-outfit bg-[#f0f4f8]">
        {/* 1. HEADER & PENCARIAN */}
        <div className="absolute top-0 left-0 w-full z-10 pointer-events-none p-4 md:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="pointer-events-auto bg-white/70 backdrop-blur-xl px-7 py-4 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-white/60 flex items-center gap-4"
          >
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-blue-500/30">
              <MapIcon size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-pacifico text-gray-800 tracking-wide drop-shadow-sm">
                Tugas GIS
              </h1>
              <p className="text-sm font-semibold text-indigo-600 font-outfit tracking-wider uppercase text-xs">
                Ahda Firly Barori
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="pointer-events-auto relative w-full md:w-[400px]"
          >
            <div className="relative flex items-center bg-white/80 backdrop-blur-xl rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-white/60 overflow-hidden group focus-within:ring-4 focus-within:ring-indigo-500/20 transition-all">
              <div className="pl-5 text-indigo-400 group-focus-within:text-indigo-600 transition-colors">
                <Search size={22} />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tempat (di sekitar Anda)..."
                className="w-full px-4 py-4 bg-transparent outline-none text-gray-700 placeholder-gray-400 font-medium text-base"
              />
              {isSearching && (
                <div className="pr-5">
                  <div className="animate-spin h-5 w-5 border-[3px] border-indigo-500 border-t-transparent rounded-full"></div>
                </div>
              )}
            </div>

            <AnimatePresence>
              {searchResults.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute top-full mt-3 w-full bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 overflow-hidden max-h-80 overflow-y-auto z-50"
                >
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => flyToResult(result.lng, result.lat)}
                      className="w-full text-left px-5 py-4 hover:bg-indigo-50/80 border-b border-gray-100 last:border-0 flex items-start gap-4 transition-colors"
                    >
                      <div
                        className={`mt-1 rounded-2xl p-2 flex-shrink-0 ${result.source === "local" ? "bg-gradient-to-br from-emerald-400 to-green-500 text-white shadow-md" : "bg-gray-100 text-gray-500"}`}
                      >
                        {result.source === "local" ? (
                          <MapPin size={18} />
                        ) : (
                          <Search size={18} />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-base line-clamp-1">
                          {result.name}
                        </p>
                        <p className="text-xs font-semibold text-indigo-500 mt-1 uppercase tracking-wider">
                          {result.source === "local"
                            ? "📍 Titik Tersimpan"
                            : "🌍 Sekitar Anda"}
                        </p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {}
        <div className="absolute right-6 top-1/2 transform -translate-y-1/2 z-10 flex flex-col gap-4 pointer-events-none">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={goToMyLocation}
            className="pointer-events-auto bg-white/90 backdrop-blur-xl p-4 rounded-full shadow-xl border border-white/60 text-indigo-600 hover:text-indigo-800 transition-colors group flex justify-center items-center"
            title="Deteksi Lokasi Saya"
          >
            <LocateFixed size={26} className="group-hover:animate-spin-slow" />
          </motion.button>

          {/* Panel Skala Zoom Diperbarui */}
          <div className="pointer-events-auto bg-white/90 backdrop-blur-xl rounded-3xl shadow-xl border border-white/60 flex flex-col items-center p-3 w-16">
            <button
              onClick={handleZoomIn}
              className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
            >
              <Plus size={24} strokeWidth={2.5} />
            </button>

            <div className="py-5 flex flex-col items-center gap-6 w-full">
              {/* Input Persentase yang Lebih Mencolok */}
              <div className="flex flex-col items-center bg-indigo-50 px-1 py-1.5 rounded-xl border border-indigo-100 w-full">
                <input
                  type="number"
                  value={zoomPercentage}
                  onChange={handleZoomPercentageChange}
                  className="w-full text-center bg-transparent text-[13px] font-bold text-indigo-700 outline-none appearance-none"
                  min="0"
                  max="100"
                />
                <span className="text-[10px] font-bold text-indigo-400 leading-none">
                  %
                </span>
              </div>

              {/* Slider Horizontal Drotasi dengan CSS (Besar & Jelas) */}
              <div className="relative h-28 w-full flex justify-center items-center">
                <input
                  type="range"
                  min="0"
                  max={MAX_ZOOM}
                  step="0.1"
                  value={viewState.zoom}
                  onChange={(e) =>
                    setViewState({
                      ...viewState,
                      zoom: parseFloat(e.target.value),
                    })
                  }
                  className="custom-slider absolute w-28 h-2.5 rounded-full outline-none"
                  style={{ transform: "rotate(-90deg)" }}
                />
              </div>
            </div>

            <button
              onClick={handleZoomOut}
              className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
            >
              <Minus size={24} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {}
        <Map
          ref={mapRef}
          {...viewState}
          onMove={(evt) => setViewState(evt.viewState)}
          onClick={handleMapClick}
          style={{ width: "100%", height: "100%" }}
          mapStyle={MAP_STYLE}
          interactiveLayerIds={["poi-labels", "place-labels", "road-label"]}
        >
          {myLocation && (
            <Marker
              longitude={myLocation.lng}
              latitude={myLocation.lat}
              anchor="bottom"
            >
              <div className="relative flex justify-center items-end h-20 w-20">
                <motion.div
                  animate={{ scale: [1, 2.5], opacity: [0.6, 0] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                  className="absolute bottom-0 w-8 h-8 bg-blue-500 rounded-full z-0"
                />
                <motion.div
                  animate={{ scale: [1, 3.5], opacity: [0.4, 0] }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeOut",
                    delay: 0.5,
                  }}
                  className="absolute bottom-0 w-8 h-8 bg-indigo-400 rounded-full z-0"
                />
                <motion.div
                  animate={{
                    y: [0, -25, 0, 5, 0],
                    scaleY: [1, 1.15, 0.8, 1.05, 1],
                    scaleX: [1, 0.85, 1.2, 0.95, 1],
                  }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    ease: "easeInOut",
                    times: [0, 0.4, 0.8, 0.9, 1],
                  }}
                  className="relative z-10 text-blue-600 drop-shadow-2xl"
                >
                  <Navigation
                    size={42}
                    className="fill-blue-500 text-white"
                    strokeWidth={1.5}
                  />
                </motion.div>
              </div>
            </Marker>
          )}

          {markers.map((marker) => {
            const catInfo = CATEGORIES[marker.category];
            const Icon = catInfo.icon;
            return (
              <Marker
                key={marker.id}
                longitude={marker.lng}
                latitude={marker.lat}
                anchor="bottom"
              >
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="cursor-pointer group relative z-20"
                >
                  <div
                    className="relative p-3 rounded-full shadow-[0_10px_25px_rgba(0,0,0,0.3)] border-4 border-white transition-transform group-hover:scale-110 group-hover:-translate-y-2"
                    style={{ backgroundColor: catInfo.color }}
                  >
                    <Icon size={20} className="text-white" />
                    <div
                      className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-4 h-4 rotate-45 z-[-1]"
                      style={{ backgroundColor: catInfo.color }}
                    ></div>
                  </div>
                  <div className="absolute bottom-full mb-5 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all bg-white/95 backdrop-blur-sm text-gray-800 px-5 py-3 rounded-2xl shadow-2xl pointer-events-none origin-bottom border border-gray-100/50 min-w-[120px] text-center">
                    <span className="font-caveat text-2xl font-bold leading-none block">
                      {marker.name}
                    </span>
                    <div className="text-xs font-outfit font-bold text-gray-400 mt-1 uppercase tracking-widest">
                      {catInfo.label}
                    </div>
                  </div>
                </motion.div>
              </Marker>
            );
          })}

          {newMarkerPos && (
            <Marker
              longitude={newMarkerPos.lng}
              latitude={newMarkerPos.lat}
              anchor="bottom"
            >
              <motion.div
                initial={{ y: -50, opacity: 0, scale: 0.3 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 15 }}
                className="relative z-30"
              >
                <MapPin
                  size={48}
                  className="text-indigo-600 drop-shadow-[0_15px_15px_rgba(0,0,0,0.4)] fill-white"
                  strokeWidth={1.5}
                />
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-5 h-1.5 bg-black/20 blur-sm rounded-full -z-10"></div>
              </motion.div>
            </Marker>
          )}
        </Map>

        {}
        <AnimatePresence>
          {newMarkerPos && (
            <motion.div
              initial={{ opacity: 0, y: 150, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 150, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-white/90 backdrop-blur-2xl rounded-[2rem] shadow-[0_30px_60px_rgba(0,0,0,0.15)] p-7 w-[92%] max-w-lg border border-white/60 z-40"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-3xl font-pacifico text-gray-800 drop-shadow-sm">
                    Tandai Disini!
                  </h3>
                  <p className="text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">
                    Simpan lokasi ke sistem
                  </p>
                </div>
                <button
                  onClick={() => setNewMarkerPos(null)}
                  className="p-2.5 bg-gray-100 hover:bg-red-100 rounded-full transition-colors text-gray-500 hover:text-red-500 shadow-inner"
                >
                  <X size={22} strokeWidth={2.5} />
                </button>
              </div>
              <div className="space-y-6">
                <div>
                  <input
                    type="text"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="Tulis nama tempat (cth: Mie Gacoan)"
                    className="w-full px-6 py-4 font-caveat text-2xl bg-white border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-gray-800 placeholder-gray-400 shadow-sm"
                    autoFocus
                  />
                </div>
                <div>
                  <div className="grid grid-cols-2 gap-4">
                    {Object.entries(CATEGORIES).map(([key, data]) => {
                      const isSelected = selectedCategory === key;
                      const CatIcon = data.icon;
                      return (
                        <button
                          key={key}
                          onClick={() => setSelectedCategory(key)}
                          className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 font-bold transition-all ${isSelected ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md scale-[1.02]" : "border-gray-100 bg-white text-gray-500 hover:border-gray-300 hover:bg-gray-50"}`}
                        >
                          <div
                            className={`p-2.5 rounded-xl ${isSelected ? "bg-indigo-500 text-white shadow-md" : "bg-gray-100 text-gray-500"}`}
                          >
                            <CatIcon size={20} />
                          </div>
                          <span className={isSelected ? "text-indigo-700" : ""}>
                            {data.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  onClick={saveLocation}
                  disabled={!locationName || !selectedCategory}
                  className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-700 hover:to-blue-600 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl shadow-indigo-500/30 hover:shadow-indigo-500/50 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed disabled:shadow-none text-lg tracking-wide"
                >
                  <Plus size={24} strokeWidth={2.5} />
                  Simpan Titik Lokasi
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
