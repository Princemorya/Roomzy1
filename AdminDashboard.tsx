import React, { useState, useEffect } from 'react';
import { useAuth } from '@/src/contexts/AuthContext';
import { 
  Users, Home, Shield, AlertTriangle, 
  Trash2, CheckCircle, Search, Database, Plus
} from 'lucide-react';
import { collection, getDocs, deleteDoc, doc, updateDoc, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { UserProfile, Property, PropertyStatus, UserRole } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { CITIES } from '@/src/constants';

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'properties'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [seedLoading, setSeedLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const userSnap = await getDocs(collection(db, 'users'));
      setUsers(userSnap.docs.map(d => d.data() as UserProfile));

      const propSnap = await getDocs(collection(db, 'properties'));
      setProperties(propSnap.docs.map(d => ({ id: d.id, ...d.data() } as Property)));
    } catch (err: any) {
      console.error(err);
      setError("Permission denied: You do not have administrative privileges to access this data.");
    } finally {
      setLoading(false);
    }
  };

  const seedData = async () => {
    if (!profile) return;
    setSeedLoading(true);
    try {
      const sampleProperties = [
        {
          title: "Luxury Penthouse with City View",
          price: 45000,
          type: "flat",
          location: { city: "Bangalore", address: "Koramangala 4th Block", lat: 12.9352, lng: 77.6245 },
          description: "High-end penthouse with floor-to-ceiling windows and premium amenities. Features 24/7 power backup and high-speed fiber internet.",
          amenities: ["WiFi", "AC", "Laundry", "Gym", "Parking", "Power Backup", "CCTV"],
          images: [
            "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Cozy Studio near Metro",
          price: 15000,
          type: "studio",
          location: { city: "Delhi", address: "Lajpat Nagar II", lat: 28.5677, lng: 77.2435 },
          description: "Perfect for students or working professionals. Fully furnished and well-connected to Delhi Metro. Includes daily cleaning.",
          amenities: ["WiFi", "Laundry", "Kitchen", "Cleaning Service", "Hot Water"],
          images: [
            "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Modern 2BHK in Gated Community",
          price: 28000,
          type: "flat",
          location: { city: "Mumbai", address: "Powai Hiranandani", lat: 19.1176, lng: 72.9060 },
          description: "Spacious house with modern fittings and access to clubhouse amenities. Very secure area with CCTV.",
          amenities: ["WiFi", "AC", "Parking", "Gym", "Pool", "CCTV", "Power Backup"],
          images: [
            "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Premium PG for Women",
          price: 12000,
          type: "pg",
          location: { city: "Pune", address: "Viman Nagar", lat: 18.5679, lng: 73.9143 },
          description: "Safe and well-maintained PG for female residents. Includes healthy meals and 24/7 security.",
          amenities: ["WiFi", "Laundry", "AC", "Meals Included", "CCTV", "Cleaning Service"],
          images: [
            "https://images.unsplash.com/photo-1555854817-5b2336a751be?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1536376073347-457393240b06?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Premium 1BHK Apartment",
          price: 22000,
          type: "flat",
          location: { city: "Hyderabad", address: "Gachibowli", lat: 17.4401, lng: 78.3489 },
          description: "Executive 1BHK close to IT Hub. Modern decor and high-speed internet.",
          amenities: ["WiFi", "AC", "Laundry", "Gym"],
          images: [
            "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Independent Floor with Terrace",
          price: 35000,
          type: "house",
          location: { city: "Gurgaon", address: "Sector 45", lat: 28.4418, lng: 77.0620 },
          description: "Large independent floor with a private terrace and 24/7 security.",
          amenities: ["WiFi", "AC", "Laundry", "Parking", "Gym"],
          images: [
            "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1464890100898-a385f744067f?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Budget Bunk Bed in Hostel",
          price: 5000,
          type: "pg",
          location: { city: "Bangalore", address: "PG Road, Whitefield", lat: 12.9698, lng: 77.7499 },
          description: "Affordable shared accommodation for bachelor students.",
          amenities: ["WiFi", "Laundry"],
          images: [
            "https://images.unsplash.com/photo-1596272875729-ed2ff7d6d9c5?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1632733711679-5292d6863f10?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Artistic Studio in Heritage Area",
          price: 32000,
          type: "studio",
          location: { city: "Mumbai", address: "Colaba", lat: 18.9067, lng: 72.8147 },
          description: "Unique studio apartment with vintage furniture and artistic vibes.",
          amenities: ["WiFi", "AC", "Kitchen"],
          images: [
            "https://images.unsplash.com/photo-1560448204-61dc36dc98c8?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1502672023488-70e25813efdf?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Spacious Bungalow Wing",
          price: 60000,
          type: "house",
          location: { city: "Chennai", address: "Adyar", lat: 13.0012, lng: 80.2565 },
          description: "Entire wing of a classic bungalow available for rent. Lush green surroundings.",
          amenities: ["WiFi", "AC", "Laundry", "Parking", "Gym", "Pool"],
          images: [
            "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&q=80&w=1000"
          ]
        },
        {
          title: "Smart Bachelor Flat - Tech Park Side",
          price: 25000,
          type: "flat",
          location: { city: "Bangalore", address: "Electronic City", lat: 12.8452, lng: 77.6602 },
          description: "Modern apartment with smart home controls and proximity to major tech parks.",
          amenities: ["WiFi", "AC", "Laundry", "Gym"],
          images: [
            "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&q=80&w=1000",
            "https://images.unsplash.com/photo-1536376073347-457393240b06?auto=format&fit=crop&q=80&w=1000"
          ]
        }
      ];

      for (const p of sampleProperties) {
        const id = `seed_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await setDoc(doc(db, 'properties', id), {
          ...p,
          ownerId: profile.uid,
          status: PropertyStatus.ACTIVE,
          isAvailable: true,
          createdAt: Date.now(),
          address: p.location.address // duplicated for compatibility
        });
      }
      
      alert("Successfully seeded 10 properties!");
      fetchData();
    } catch (err: any) {
      console.error(err);
      alert("Seeding failed: " + err.message);
    } finally {
      setSeedLoading(false);
    }
  };

  useEffect(() => {
    if (profile?.role === UserRole.ADMIN) {
      fetchData();
    } else if (profile) {
      setError("Access Denied: You do not have permissions to view this dashboard.");
      setLoading(false);
    }
  }, [profile]);

  const handleDeleteProperty = async (id: string) => {
    if (profile?.role !== UserRole.ADMIN) return;
    if (!window.confirm("Are you sure you want to delete this property?")) return;
    
    try {
      await deleteDoc(doc(db, 'properties', id));
      setProperties(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleUserRole = async (uid: string, currentRole: UserRole) => {
    if (profile?.role !== UserRole.ADMIN) return;
    const newRole = currentRole === UserRole.TENANT ? UserRole.OWNER : UserRole.TENANT;
    
    try {
      await updateDoc(doc(db, 'users', uid), { role: newRole });
      setUsers(prev => prev.map(u => u.uid === uid ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error(err);
    }
  };

  if (profile?.role !== UserRole.ADMIN) {
    return <div className="p-20 text-center font-bold text-red-600">Access Denied</div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-extrabold text-neutral-900 flex items-center gap-3">
          <Shield className="h-8 w-8 text-orange-600" />
          Admin Control Center
        </h1>
        <div className="flex gap-3">
          <button 
            onClick={seedData}
            disabled={seedLoading}
            className="flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2 text-sm font-bold text-white hover:bg-neutral-800 transition-all disabled:opacity-50"
          >
            {seedLoading ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Database className="h-4 w-4" />}
            Seed Data
          </button>
          <button 
            onClick={fetchData}
            className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-bold hover:bg-neutral-50 transition-all"
          >
            Refresh Data
          </button>
        </div>
      </div>
      
      {error && (
        <div className="rounded-2xl bg-red-50 p-6 text-center border border-red-100 italic font-medium text-red-600">
          {error}
          <p className="mt-2 text-xs font-normal">Please ensure you are logged in with the correct credentials or that the admin marker is set in Firestore.</p>
        </div>
      )}

      <div className="flex gap-4 border-b border-neutral-100">
        <button 
          onClick={() => setActiveTab('users')}
          className={cn("pb-4 text-sm font-bold transition-all px-2", activeTab === 'users' ? "text-orange-600 border-b-2 border-orange-600" : "text-neutral-400 hover:text-neutral-900")}
        >
          Manage Users ({users.length})
        </button>
        <button 
          onClick={() => setActiveTab('properties')}
          className={cn("pb-4 text-sm font-bold transition-all px-2", activeTab === 'properties' ? "text-orange-600 border-b-2 border-orange-600" : "text-neutral-400 hover:text-neutral-900")}
        >
          Manage Properties ({properties.length})
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>
      ) : activeTab === 'users' ? (
        <UserTable users={users} onToggleRole={handleToggleUserRole} />
      ) : (
        <PropertyTable properties={properties} onDelete={handleDeleteProperty} />
      )}
    </div>
  );
}

function UserTable({ users, onToggleRole }: { users: UserProfile[], onToggleRole: (uid: string, role: UserRole) => void }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-neutral-100 bg-white">
      <table className="w-full text-left">
        <thead className="bg-neutral-50 border-b border-neutral-100">
          <tr>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">User</th>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">Role</th>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">Joined</th>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-50">
          {users.map(user => (
            <tr key={user.uid} className="hover:bg-neutral-50/50">
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                    {user.displayName ? user.displayName[0] : 'U'}
                  </div>
                  <div>
                    <div className="font-bold text-neutral-900">{user.displayName || 'User'}</div>
                    <div className="text-xs text-neutral-500">{user.email}</div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <button 
                  onClick={() => onToggleRole(user.uid, user.role)}
                  className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider", 
                    user.role === 'admin' ? "bg-purple-50 text-purple-600 cursor-not-allowed" : 
                    user.role === 'owner' ? "bg-blue-50 text-blue-600" : "bg-neutral-50 text-neutral-600"
                  )}
                >
                  {user.role}
                </button>
              </td>
              <td className="px-6 py-4 text-sm text-neutral-500">
                {new Date(user.createdAt).toLocaleDateString()}
              </td>
              <td className="px-6 py-4">
                 {user.role !== 'admin' && (
                  <button className="text-neutral-400 hover:text-red-600 transition-colors">
                    <Trash2 className="h-5 w-5" />
                  </button>
                 )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PropertyTable({ properties, onDelete }: { properties: Property[], onDelete: (id: string) => void }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-neutral-100 bg-white shadow-sm">
      <table className="w-full text-left">
        <thead className="bg-neutral-50 border-b border-neutral-100">
          <tr>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">Property</th>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">City</th>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">Status</th>
            <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-neutral-500">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-50">
          {properties.map(p => (
            <tr key={p.id} className="hover:bg-neutral-50/50">
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <img src={p.images?.[0] || 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=200'} className="h-10 w-10 rounded-lg object-cover" alt="p" />
                  <div className="font-bold text-neutral-900">{p.title}</div>
                </div>
              </td>
              <td className="px-6 py-4 text-sm text-neutral-500">{p.location.city}</td>
              <td className="px-6 py-4">
                <span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider", 
                  p.status === PropertyStatus.ACTIVE ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                )}>
                  {p.status}
                </span>
              </td>
              <td className="px-6 py-4 flex gap-2">
                <button 
                  onClick={() => onDelete(p.id)}
                  className="text-neutral-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

