import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  BarChart3, Home, PlusCircle, Calendar, MessageSquare, 
  MapPin, Check, X, ArrowUpRight, TrendingUp, Users, Wallet
} from 'lucide-react';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { useAuth } from '@/src/contexts/AuthContext';
import { Property, Booking, BookingStatus, PropertyStatus, UserRole } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { AMENITIES_LIST, CITIES, PROPERTY_TYPES, CITY_COORDINATES } from '@/src/constants';
import { Upload, Camera } from 'lucide-react';

export default function OwnerDashboard() {
  const { profile } = useAuth();
  const location = useLocation();

  const navItems = [
    { name: 'Overview', path: '/owner', icon: BarChart3 },
    { name: 'My Listings', path: '/owner/listings', icon: Home },
    { name: 'Bookings', path: '/owner/bookings', icon: Calendar },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-extrabold text-neutral-900">Owner Dashboard</h1>
        <div className="flex gap-2">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all",
                location.pathname === item.path 
                  ? "bg-neutral-900 text-white shadow-lg shadow-neutral-200" 
                  : "bg-white text-neutral-500 border border-neutral-100 hover:border-neutral-900 hover:text-neutral-900"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
          <Link 
            to="/owner/listings/new"
            className="flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-orange-100 hover:bg-orange-700"
          >
            <PlusCircle className="h-4 w-4" />
            New Listing
          </Link>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/listings" element={<ListingsManagement />} />
        <Route path="/listings/new" element={<PropertyForm />} />
        <Route path="/bookings" element={<OwnerBookings />} />
      </Routes>
    </div>
  );
}

function Overview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ earnings: 0, active: 0, totalBookings: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      try {
        const propsQuery = query(collection(db, 'properties'), where('ownerId', '==', user.uid));
        const propsSnap = await getDocs(propsQuery);
        const activeCount = propsSnap.docs.filter(d => (d.data() as Property).status === PropertyStatus.ACTIVE).length;
        
        const bookingsQuery = query(collection(db, 'bookings'), where('ownerId', '==', user.uid));
        const bookingsSnap = await getDocs(bookingsQuery);
        let earnings = 0;
        let totalBookings = bookingsSnap.size;
        
        bookingsSnap.docs.forEach(d => {
          const b = d.data() as Booking;
          if (b.status === BookingStatus.CONFIRMED) {
            earnings += Number(b.amount) || 0;
          }
        });
        
        setStats({ earnings, active: activeCount, totalBookings });
      } catch (err) {
        console.error(err);
      }
    };
    fetchStats();
  }, [user]);

  const cards = [
    { label: 'Total Earnings', value: `₹${stats.earnings.toLocaleString()}`, icon: Wallet, color: 'text-green-600', bg: 'bg-green-50' },
    { label: 'Active Listings', value: stats.active, icon: Home, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Total Bookings', value: stats.totalBookings, icon: Users, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Growth', value: '+12%', icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(card => (
          <div key={card.label} className="rounded-3xl border border-neutral-100 bg-white p-6 shadow-sm">
            <div className={cn("inline-flex rounded-xl p-3", card.bg, card.color)}>
              <card.icon className="h-6 w-6" />
            </div>
            <div className="mt-4">
              <p className="text-sm font-bold uppercase tracking-wider text-neutral-400">{card.label}</p>
              <h3 className="mt-1 text-2xl font-black text-neutral-900">{card.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-neutral-100 bg-white p-8">
        <h2 className="text-xl font-bold text-neutral-900">Recent Activity</h2>
        <div className="mt-6 flex h-64 items-center justify-center text-neutral-400 font-medium text-center max-w-sm mx-auto">
          Insights will appear here once you have more confirmed bookings.
        </div>
      </div>
    </div>
  );
}

function ListingsManagement() {
  const { user, profile } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchListings = async () => {
      if (!user) return;
      try {
        const q = query(collection(db, 'properties'), where('ownerId', '==', user.uid));
        const snap = await getDocs(q);
        setProperties(snap.docs.map(d => ({ id: d.id, ...d.data() } as Property)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchListings();
  }, [user]);

  const toggleAvailability = async (id: string, current: boolean) => {
    if (profile?.role !== UserRole.OWNER) {
      alert("Access denied: You must be an owner to perform this action.");
      return;
    }
    try {
      await updateDoc(doc(db, 'properties', id), { isAvailable: !current });
      setProperties(prev => prev.map(p => p.id === id ? { ...p, isAvailable: !current } : p));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `properties/${id}`);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>;

  return (
    <div className="grid gap-6">
      {properties.length > 0 ? (
        properties.map(p => (
          <div key={p.id} className="flex flex-col gap-6 rounded-3xl border border-neutral-100 bg-white p-6 sm:flex-row sm:items-center">
            <img src={p.images[0] || 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=400'} className="h-20 w-20 rounded-2xl object-cover" alt="p" />
            <div className="flex-grow">
              <h3 className="text-lg font-bold text-neutral-900">{p.title}</h3>
              <p className="flex items-center gap-1 text-sm text-neutral-500"><MapPin className="h-3 w-3" /> {p.location.city}, {p.location.area}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Status</span>
                <button 
                  onClick={() => toggleAvailability(p.id, p.isAvailable)}
                  className={cn("mt-1 flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-all", p.isAvailable ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600")}
                >
                  <div className={cn("h-1.5 w-1.5 rounded-full", p.isAvailable ? "bg-green-600" : "bg-red-600")} />
                  {p.isAvailable ? 'Available' : 'Occupied'}
                </button>
              </div>
              <Link to={`/property/${p.id}`} className="rounded-xl border border-neutral-200 p-2 text-neutral-500 hover:text-neutral-900">
                <ArrowUpRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border">No listings yet. Create your first one.</div>
      )}
    </div>
  );
}

function PropertyForm() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    city: 'Mumbai',
    area: '',
    address: '',
    price: 0,
    type: 'room' as 'room' | 'pg',
    amenities: [] as string[]
  });
  const [images, setImages] = useState<string[]>(['']);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || profile?.role !== UserRole.OWNER) {
      alert("Access denied: You must be an owner to list properties.");
      return;
    }
    
    setLoading(true);
    setUploading(true);
    
    try {
      // Handle image uploads to Firebase Storage
      const uploadedUrls = await Promise.all(
        selectedFiles.map(async (file) => {
          const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.name}`;
          const fileRef = ref(storage, `properties/${user.uid}/${fileName}`);
          await uploadBytes(fileRef, file);
          return getDownloadURL(fileRef);
        })
      );

      const manualImages = images.filter(img => img.trim() !== '');
      const validImages = [...manualImages, ...uploadedUrls];

      if (validImages.length === 0) {
        alert("Please add at least one image (either upload or URL).");
        setLoading(false);
        setUploading(false);
        return;
      }

      // Default coordinates if not provided (simulating map pick)
      const cityCoords = CITY_COORDINATES[formData.city] || { lat: 20.5937, lng: 78.9629 };
      const randomOffset = () => (Math.random() - 0.5) * 0.05; // Add small randomness for pins nearby

      await addDoc(collection(db, 'properties'), {
        ...formData,
        ownerId: user.uid,
        location: { 
          city: formData.city, 
          area: formData.area,
          lat: cityCoords.lat + randomOffset(),
          lng: cityCoords.lng + randomOffset()
        },
        images: validImages,
        isAvailable: true,
        status: PropertyStatus.ACTIVE,
        createdAt: Date.now()
      });
      alert("Property listed successfully!");
      window.location.href = '/owner/listings';
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'properties');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeSelectedFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const toggleAmenity = (name: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.includes(name) 
        ? prev.amenities.filter(a => a !== name) 
        : [...prev.amenities, name]
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-8 rounded-3xl border border-neutral-100 bg-white p-8">
      <div className="space-y-4">
        <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">Property Title</label>
        <input 
          required 
          placeholder="Cozy Single Room near Metro" 
          value={formData.title}
          onChange={e => setFormData({ ...formData, title: e.target.value })}
          className="w-full rounded-xl border border-neutral-200 p-4 focus:border-orange-500 outline-none" 
        />
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">City</label>
            <select 
              className="mt-2 w-full rounded-xl border border-neutral-200 p-4"
              value={formData.city}
              onChange={e => setFormData({ ...formData, city: e.target.value })}
            >
              {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">Area</label>
            <input 
              required 
              placeholder="e.g. Andheri West" 
              value={formData.area}
              onChange={e => setFormData({ ...formData, area: e.target.value })}
              className="mt-2 w-full rounded-xl border border-neutral-200 p-4 outline-none focus:border-orange-500" 
            />
            <p className="mt-1 text-[10px] text-neutral-400 italic">Approximate location will be shown on the map view.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">Monthly Rent (₹)</label>
            <input 
              type="number" 
              required 
              value={formData.price}
              onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
              className="mt-2 w-full rounded-xl border border-neutral-200 p-4" 
            />
          </div>
          <div>
            <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">Type</label>
            <select 
              className="mt-2 w-full rounded-xl border border-neutral-200 p-4"
              value={formData.type}
              onChange={e => setFormData({ ...formData, type: e.target.value as any })}
            >
              {PROPERTY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">Property Images</label>
            <p className="mt-1 text-xs text-neutral-500">Upload high-quality images of your property to attract more tenants.</p>
            
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {selectedFiles.map((file, index) => (
                <div key={index} className="relative aspect-square rounded-2xl border-2 border-dashed border-neutral-100 bg-neutral-50">
                  <img 
                    src={URL.createObjectURL(file)} 
                    className="h-full w-full rounded-2xl object-cover" 
                    alt="preview" 
                  />
                  <button 
                    type="button"
                    onClick={() => removeSelectedFile(index)}
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow-lg hover:bg-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-white transition-all hover:border-orange-500 hover:bg-orange-50">
                <Upload className="h-6 w-6 text-neutral-400" />
                <span className="mt-2 text-[10px] font-bold text-neutral-500 uppercase">Upload</span>
                <input 
                  type="file" 
                  multiple 
                  accept="image/*" 
                  onChange={handleFileChange} 
                  className="hidden" 
                />
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-neutral-400 uppercase tracking-wide">Or add image URLs</label>
              <button 
                type="button" 
                onClick={() => setImages([...images, ''])}
                className="text-[10px] font-bold text-orange-600 hover:text-orange-700 uppercase"
              >
                + Add Row
              </button>
            </div>
            <div className="space-y-3">
              {images.map((url, index) => (
                <div key={index} className="flex gap-2">
                  <input 
                    placeholder="https://..."
                    value={url}
                    onChange={e => {
                      const newImages = [...images];
                      newImages[index] = e.target.value;
                      setImages(newImages);
                    }}
                    className="w-full rounded-xl border border-neutral-200 p-4 text-xs focus:border-orange-500 outline-none" 
                  />
                  {images.length > 1 && (
                    <button 
                      type="button" 
                      onClick={() => setImages(images.filter((_, i) => i !== index))}
                      className="flex items-center justify-center rounded-xl border border-neutral-200 px-4 text-neutral-400 hover:border-red-500 hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-sm font-bold text-neutral-900 uppercase tracking-wide">Amenities</label>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {AMENITIES_LIST.map(a => (
              <button
                key={a}
                type="button"
                onClick={() => toggleAmenity(a)}
                className={cn(
                  "rounded-lg px-3 py-2 text-xs font-bold border transition-all",
                  formData.amenities.includes(a) ? "bg-orange-600 text-white border-orange-600" : "bg-white text-neutral-500 border-neutral-100 hover:border-orange-600"
                )}
              >
                {a}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button 
        type="submit" 
        disabled={loading || uploading}
        className="w-full rounded-2xl bg-orange-600 py-4 font-bold text-white hover:bg-orange-700 disabled:opacity-50"
      >
        {uploading ? 'Uploading Images...' : loading ? 'Submitting...' : 'List Property'}
      </button>
    </form>
  );
}

function OwnerBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<(Booking & { tenant?: any })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!user) return;
      try {
        const q = query(collection(db, 'bookings'), where('ownerId', '==', user.uid));
        const snap = await getDocs(q);
        const results = await Promise.all(snap.docs.map(async d => {
          const b = { id: d.id, ...d.data() } as Booking;
          const userSnap = await getDoc(doc(db, 'users', b.tenantId));
          return { ...b, tenant: userSnap.data() };
        }));
        setBookings(results.sort((a, b) => b.createdAt - a.createdAt));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, [user]);

  const updateStatus = async (id: string, status: BookingStatus) => {
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status } : b));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>;

  return (
    <div className="grid gap-6">
      {bookings.length > 0 ? (
        bookings.map(b => (
          <div key={b.id} className="flex flex-col gap-6 rounded-3xl border border-neutral-100 bg-white p-6 sm:flex-row sm:items-center">
            <div className="flex-grow">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Request from</span>
                <h3 className="font-bold text-neutral-900">{b.tenant?.displayName}</h3>
              </div>
              <p className="mt-1 text-sm text-neutral-500">Booked for ₹{b.amount} on {new Date(b.createdAt).toLocaleDateString()}</p>
            </div>
            
            <div className="flex gap-2">
              {b.status === BookingStatus.PENDING ? (
                <>
                  <button 
                    onClick={() => updateStatus(b.id, BookingStatus.CONFIRMED)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-green-50 text-green-600 hover:bg-green-600 hover:text-white"
                  >
                    <Check className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={() => updateStatus(b.id, BookingStatus.CANCELLED)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </>
              ) : (
                <span className={cn("rounded-full px-4 py-1 text-xs font-bold uppercase tracking-wider", 
                  b.status === BookingStatus.CONFIRMED ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                )}>
                  {b.status}
                </span>
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-20 bg-white rounded-3xl border">No booking requests yet.</div>
      )}
    </div>
  );
}
