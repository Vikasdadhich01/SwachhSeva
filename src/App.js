import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, collection, onSnapshot, addDoc, serverTimestamp, query, where, updateDoc } from 'firebase/firestore';

// Define the custom colors for the app
const colors = {
  'bg-primary': '#F0F8FF', // Alice Blue
  'text-primary': '#1A1A1A', // Dark Gray
  'green-dark': '#006400',  // Dark Green
  'green-light': '#32CD32', // Lime Green
  'pink-dark': '#C71585',  // Medium Violet Red
  'pink-light': '#FF69B4', // Hot Pink
  'orange-saffron': '#FF9933', // Indian Flag Saffron
  'green-india': '#138808', // Indian Flag Green
  'blue-chakra': '#000080', // Ashoka Chakra Navy Blue
};

// Your provided Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuSZCSL2_7UV2DuNlnU8jggGjr3EKX0N4",
  authDomain: "swachhseva-5d6b8.firebaseapp.com",
  projectId: "swachhseva-5d6b8",
  storageBucket: "swachhseva-5d6b8.firebasestorage.app",
  messagingSenderId: "160931767539",
  appId: "1:160931767539:web:afe65ea63c5f4dfae70386",
  measurementId: "G-7GKCCE5N9N"
};

const appId = firebaseConfig.projectId;
const initialAuthToken = "";

// Main App Component
const App = () => {
  const [activeTab, setActiveTab] = useState('report');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);

  const [reports, setReports] = useState([]);
  const [swaps, setSwaps] = useState([]);
  const [ecoPoints, setEcoPoints] = useState(0);

  // Initialize Firebase and Auth
  useEffect(() => {
    const initializeFirebase = async () => {
      try {
        const app = initializeApp(firebaseConfig);
        const authInstance = getAuth(app);
        const dbInstance = getFirestore(app);
        setAuth(authInstance);
        setDb(dbInstance);

        onAuthStateChanged(authInstance, async (user) => {
          if (user) {
            setUserId(user.uid);
            // Fetch or create user profile
            const userDocRef = doc(dbInstance, `/artifacts/${appId}/users/${user.uid}/profile/main`);
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
              setProfile(userDocSnap.data());
              setEcoPoints(userDocSnap.data().ecoPoints || 0);
            } else {
              const newProfile = {
                name: 'Anonymous User',
                bio: 'A new user on SwachhSeva!',
                ecoPoints: 0,
                reportsSubmitted: 0,
                swapsCompleted: 0,
                profileImageUrl: `https://placehold.co/100x100/${colors['green-dark'].substring(1)}/${colors['bg-primary'].substring(1)}?text=SS`,
                createdAt: serverTimestamp(),
              };
              await setDoc(userDocRef, newProfile);
              setProfile(newProfile);
            }
          } else {
            // No user is signed in, handle anonymous sign-in
            if (initialAuthToken) {
              await signInWithCustomToken(authInstance, initialAuthToken);
            } else {
              await signInAnonymously(authInstance);
            }
          }
          setIsAuthReady(true);
        });
      } catch (e) {
        console.error("Firebase initialization failed:", e);
      }
    };
    initializeFirebase();
  }, []);

  // Listen for real-time updates on reports and swaps
  useEffect(() => {
    if (!isAuthReady || !db || !userId) return;

    // User's Reports Listener
    const reportsQuery = query(collection(db, `/artifacts/${appId}/public/data/reports`), where('reportedBy', '==', userId));
    const unsubscribeReports = onSnapshot(reportsQuery, (snapshot) => {
      const newReports = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setReports(newReports);
    });

    // Swaps Listener (for Impact tracking)
    const swapsQuery = query(collection(db, `/artifacts/${appId}/public/data/swaps`));
    const unsubscribeSwaps = onSnapshot(swapsQuery, (snapshot) => {
      const newSwaps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setSwaps(newSwaps);
    });

    // User Profile Listener
    const userDocRef = doc(db, `/artifacts/${appId}/users/${userId}/profile/main`);
    const unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setProfile(data);
        setEcoPoints(data.ecoPoints || 0);
      }
    });

    return () => {
      unsubscribeReports();
      unsubscribeSwaps();
      unsubscribeProfile();
    };
  }, [isAuthReady, db, userId]);

  const handleEarnEcoPoints = async (points, achievementType) => {
    if (!db || !userId) return;
    try {
      const userDocRef = doc(db, `/artifacts/${appId}/users/${userId}/profile/main`);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const currentData = userDocSnap.data();
        const updatedPoints = (currentData.ecoPoints || 0) + points;
        let updatedData = { ecoPoints: updatedPoints };
        
        if (achievementType === 'report') {
          updatedData.reportsSubmitted = (currentData.reportsSubmitted || 0) + 1;
        } else if (achievementType === 'swap') {
          updatedData.swapsCompleted = (currentData.swapsCompleted || 0) + 1;
        }

        await setDoc(userDocRef, updatedData, { merge: true });
        
      }
    } catch (e) {
      console.error("Error updating user data:", e);
    }
  };

  const handleTabClick = (tabName) => {
    setActiveTab(tabName);
  };

  const openProfileModal = () => {
    setIsProfileOpen(true);
  };

  const closeProfileModal = () => {
    setIsProfileOpen(false);
  };

  if (!isAuthReady) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: colors['bg-primary'] }}>
        Loading...
      </div>
    );
  }

  return (
    <div
      className="app-container flex flex-col min-h-screen font-sans bg-cover bg-center h-full w-full"
      style={{
        backgroundImage: 'linear-gradient(to bottom, #FF9933, #FFFFFF, #138808)',
        color: colors['text-primary'],
      }}
    >
      {/* Semi-transparent overlay to ensure text readability */}
      <div className="absolute inset-0 bg-white opacity-90 z-0"></div>

      <style>{`
        .green-button {
          background-color: ${colors['green-dark']};
          color: white;
          padding: 0.75rem 1.5rem;
          border-radius: 9999px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          font-weight: 600;
          transition: background-color 0.3s;
        }
        .green-button:hover {
          background-color: ${colors['green-light']};
        }
        .pink-button {
          background-color: ${colors['pink-dark']};
          color: white;
          padding: 0.75rem 1.5rem;
          border-radius: 9999px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          font-weight: 600;
          transition: background-color 0.3s;
        }
        .pink-button:hover {
          background-color: ${colors['pink-light']};
        }
      `}</style>
      
      {/* Content wrapper with z-index to be on top of the overlay */}
      <div className="relative z-10 flex flex-col flex-grow">
        {/* Header */}
        <header className="flex justify-between items-center p-4 border-b border-gray-200">
          <h1 className="text-3xl font-bold">
            <span style={{ color: colors['orange-saffron'] }}>Swachh</span>
            <span style={{ color: colors['green-india'] }}>Seva</span>
          </h1>
          <div className="relative">
            <button onClick={openProfileModal} className="w-10 h-10 rounded-full overflow-hidden border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
              <img src={profile?.profileImageUrl} alt="Profile" className="w-full h-full object-cover" />
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-grow p-4 overflow-y-auto">
          {activeTab === 'report' && <ReportWaste onReportSuccess={handleEarnEcoPoints} db={db} appId={appId} userId={userId} />}
          {activeTab === 'trackreports' && <TrackReports reports={reports} />}
          {activeTab === 'swap' && <SwapHub onSwapSuccess={handleEarnEcoPoints} db={db} appId={appId} userId={userId} />}
          {activeTab === 'volunteer' && <VolunteerSection />}
          {activeTab === 'impact' && <MyImpact points={ecoPoints} reports={reports} swaps={swaps} userId={userId} />}
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 bg-white shadow-lg rounded-t-2xl p-2 flex justify-around items-center" style={{ backgroundColor: colors['bg-primary'] }}>
          <NavButton icon="📸" label="Report" active={activeTab === 'report'} onClick={() => handleTabClick('report')} />
          <NavButton icon="📝" label="Track Reports" active={activeTab === 'trackreports'} onClick={() => handleTabClick('trackreports')} />
          <NavButton icon="♻️" label="Swap" active={activeTab === 'swap'} onClick={() => handleTabClick('swap')} />
          <NavButton icon="🤝" label="Volunteer" active={activeTab === 'volunteer'} onClick={() => handleTabClick('volunteer')} />
          <NavButton icon="📊" label="My Impact" active={activeTab === 'impact'} onClick={() => handleTabClick('impact')} />
        </nav>
      </div>

      {/* Profile Modal */}
      {isProfileOpen && (
        <ProfileModal profile={profile} userId={userId} onClose={closeProfileModal} />
      )}
    </div>
  );
};

// Reusable NavButton Component
const NavButton = ({ icon, label, active, onClick }) => {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center p-2 rounded-xl transition-all duration-300 ${
        active ? 'transform scale-110 shadow-lg' : ''
      }`}
      style={{
        backgroundColor: active ? colors['pink-light'] : 'transparent',
        color: active ? 'white' : colors['green-dark'],
      }}
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-xs mt-1 font-semibold">{label}</span>
    </button>
  );
};

// 🗑️ Report Waste Component
const ReportWaste = ({ onReportSuccess, db, appId, userId }) => {
  const [photo, setPhoto] = useState(null);
  const [location, setLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState('');
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);
  
  const handleSubmitReport = async (reportData) => {
    setMessage('Submitting report...');
    try {
      const reportsCollectionRef = collection(db, `/artifacts/${appId}/public/data/reports`);
      const newReport = {
        photoUrl: reportData.photoUrl,
        location: reportData.location,
        analysis: reportData.analysis,
        status: 'Reported',
        reportedBy: userId,
        timestamp: serverTimestamp(),
      };
      await addDoc(reportsCollectionRef, newReport);
      onReportSuccess(10, 'report'); // Award 10 Eco Points for reporting
      setMessage('Report submitted successfully! You earned 10 Eco Points.');
      setPhoto(null);
      setLocation(null);
      setAnalysisResult('');
      fileInputRef.current.value = null; // Clear the file input
    } catch (e) {
      console.error("Error submitting report:", e);
      setMessage('Error submitting report. Please try again.');
      setIsLoading(false);
    }
  };


  const handleReportFlow = async (file) => {
    setIsLoading(true);
    setPhoto(URL.createObjectURL(file));
    setMessage('Capturing location and analyzing waste...');
    setAnalysisResult('');
    
    // 1. Capture Location automatically
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setLocation(newLocation);

          // 2. Analyze with AI automatically
          try {
            const chatHistory = [];
            chatHistory.push({ role: "user", parts: [{ text: "Analyze a photo of garbage. Identify the types of waste, provide a brief description, and suggest a severity level (small, medium, or large). For example: 'This image shows a medium pile of plastic bottles and cardboard boxes, suggesting household waste. Severity: Medium.'" }] });
            const payload = { contents: chatHistory };
            const apiKey = "";
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
            const response = await fetch(apiUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (result.candidates && result.candidates.length > 0 && result.candidates[0].content && result.candidates[0].content.parts && result.candidates[0].content.parts.length > 0) {
              const aiAnalysis = result.candidates[0].content.parts[0].text;
              setAnalysisResult(aiAnalysis);
              setMessage('Analysis complete! Submitting report now...');
              // Automatically submit report
              await handleSubmitReport({
                photoUrl: URL.createObjectURL(file),
                location: newLocation,
                analysis: aiAnalysis
              });

            } else {
              setAnalysisResult('AI analysis failed. Please try again.');
              setMessage('Analysis failed.');
              setIsLoading(false);
            }
          } catch (e) {
            console.error("Error during AI analysis:", e);
            setAnalysisResult('An error occurred during AI analysis. Please try again.');
            setMessage('Analysis failed.');
            setIsLoading(false);
          }
        },
        (error) => {
          setMessage(`Error getting location: ${error.message}`);
          setLocation(null);
          setIsLoading(false);
        }
      );
    } else {
      setMessage('Geolocation is not supported by your browser.');
      setIsLoading(false);
    }
  };
  
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleReportFlow(file);
    }
  };

  return (
    <div className="flex flex-col items-center p-4">
      <h2 className="text-2xl font-bold mb-4" style={{ color: colors['green-dark'] }}>Report Waste</h2>
      <p className="text-center mb-6 max-w-sm">
        Click to upload a photo. Your location and an AI analysis will be generated and submitted automatically.
      </p>

      <div className="w-full flex flex-col items-center space-y-4">
        {photo && (
          <img src={photo} alt="Waste to report" className="w-full max-w-sm h-64 object-cover rounded-xl shadow-md" />
        )}
        <label className="green-button cursor-pointer">
          {isLoading ? 'Processing...' : 'Upload Photo'}
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
        </label>
        
        {isLoading && (
          <div className="bg-white p-4 rounded-xl shadow-md max-w-sm w-full text-center">
            <p className="text-sm">{message}</p>
          </div>
        )}
        
        {!isLoading && analysisResult && (
          <div className="bg-white p-4 rounded-xl shadow-md max-w-sm w-full">
            <h3 className="font-semibold" style={{ color: colors['green-dark'] }}>AI Analysis:</h3>
            <p className="text-sm mt-1">{analysisResult}</p>
            {location && (
              <p className="text-xs text-gray-500 mt-2">Location: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// 📝 Track Reports Component
const TrackReports = ({ reports }) => {
  const [activeReportId, setActiveReportId] = useState(null);

  const toggleDetails = (id) => {
    setActiveReportId(activeReportId === id ? null : id);
  };

  // This is a simulated function to update the status. In a real app, this would be an admin action.
  const updateReportStatus = async (reportId) => {
    alert(`Simulating status update for report ${reportId}. In a real app, this would be handled by an admin.`);
  };

  return (
    <div className="flex flex-col items-center p-4">
      <h2 className="text-2xl font-bold mb-4" style={{ color: colors['green-dark'] }}>Track Reports</h2>
      <p className="text-center mb-6 max-w-sm">
        Track the status of the reports you have submitted.
      </p>

      <div className="w-full max-w-lg space-y-4">
        {reports.length === 0 ? (
          <p className="text-center text-gray-500">You haven't submitted any reports yet.</p>
        ) : (
          reports.map((report) => (
            <div key={report.id} className="bg-white rounded-xl shadow-md p-4">
              <div className="flex justify-between items-center cursor-pointer" onClick={() => toggleDetails(report.id)}>
                <div>
                  <h3 className="font-semibold" style={{ color: colors['green-dark'] }}>Report {report.id.substring(0, 8)}</h3>
                  <p className="text-sm text-gray-500">Status: <span className="font-bold" style={{ color: report.status === 'Cleaned' ? colors['green-dark'] : colors['pink-dark'] }}>{report.status}</span></p>
                </div>
                <span className="text-xl">{activeReportId === report.id ? '▲' : '▼'}</span>
              </div>
              {activeReportId === report.id && (
                <div className="mt-4 border-t pt-4">
                  <p className="text-sm">
                    **AI Analysis:** {report.analysis}
                  </p>
                  <img src={report.photoUrl} alt="Reported waste" className="w-full h-32 object-cover rounded-md mt-2" />
                  <p className="text-xs text-gray-500 mt-2">
                    Reported on: {report.timestamp?.toDate().toLocaleString() || 'N/A'}
                  </p>
                  <button onClick={() => updateReportStatus(report.id)} className="green-button text-xs mt-4">
                    Simulate Cleanup
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ♻️ Swap Hub Component
const SwapHub = ({ onSwapSuccess, db, appId, userId }) => {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [upcyclingIdea, setUpcyclingIdea] = useState(null);
  
  useEffect(() => {
    const fetchItems = async () => {
      setIsLoading(true);
      try {
        const chatHistory = [];
        const prompt = "Generate a JSON array of 5 items for a community swap hub. Each item object should have 'name', 'description', 'category', 'condition' ('New', 'Used', 'Good as new'), and 'imageUrl' (use a placeholder image URL like https://placehold.co/150x150/006400/F0F8FF?text=SwapItem).";
        chatHistory.push({ role: "user", parts: [{ text: prompt }] });
        const payload = {
            contents: chatHistory,
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: "ARRAY",
                    items: {
                        type: "OBJECT",
                        properties: {
                            "name": { "type": "STRING" },
                            "description": { "type": "STRING" },
                            "category": { "type": "STRING" },
                            "condition": { "type": "STRING" },
                            "imageUrl": { "type": "STRING" },
                        }
                    }
                }
            }
        };
        const apiKey = "";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        
        const response = await fetch(apiUrl, {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        const jsonString = result.candidates?.[0]?.content?.parts?.[0]?.text;
        if (jsonString) {
          const parsedJson = JSON.parse(jsonString);
          setItems(parsedJson);
        } else {
          setMessage('Failed to generate swap items.');
        }

      } catch (e) {
        console.error("Error generating swap items:", e);
        setMessage('An error occurred. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchItems();
  }, []);

  const handleSwapClick = async (item) => {
    // This is a simulation of a swap transaction
    setMessage(`You have successfully swapped for a ${item.name}! You earned 5 Eco Points.`);
    onSwapSuccess(5, 'swap');
  };

  const getUpcyclingIdea = async (itemName) => {
    setMessage('Generating upcycling idea...');
    try {
      const chatHistory = [];
      const prompt = `Give a short, creative upcycling idea for a household item like '${itemName}'. For example, for a 'glass jar', you could say 'Turn it into a stylish candle holder or a unique pencil stand.'`;
      chatHistory.push({ role: "user", parts: [{ text: prompt }] });
      const payload = { contents: chatHistory };
      const apiKey = "";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
      
      const response = await fetch(apiUrl, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      const idea = result.candidates?.[0]?.content?.parts?.[0]?.text;
      if (idea) {
        setUpcyclingIdea(idea);
        setMessage('');
      } else {
        setUpcyclingIdea('Could not generate an idea. Please try again.');
      }
    } catch (e) {
      console.error("Error generating upcycling idea:", e);
      setUpcyclingIdea('An error occurred. Please try again.');
    }
  };

  return (
    <div className="flex flex-col items-center p-4">
      <h2 className="text-2xl font-bold mb-4" style={{ color: colors['green-dark'] }}>Swap Hub</h2>
      <p className="text-center mb-6 max-w-sm">
        Find new homes for your pre-loved items and discover treasures from others.
      </p>

      {isLoading ? (
        <p>Loading swap items...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-2xl">
          {items.map((item, index) => (
            <div key={index} className="bg-white rounded-xl shadow-md overflow-hidden p-4">
              <img src={item.imageUrl} alt={item.name} className="w-full h-40 object-cover rounded-lg mb-2" />
              <h3 className="font-semibold text-lg">{item.name}</h3>
              <p className="text-sm text-gray-600 mb-2">{item.description}</p>
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>Category: {item.category}</span>
                <span>Condition: {item.condition}</span>
              </div>
              <button onClick={() => handleSwapClick(item)} className="green-button mt-4 w-full">
                Swap
              </button>
              <button onClick={() => getUpcyclingIdea(item.name)} className="pink-button mt-2 w-full">
                Upcycling Idea
              </button>
            </div>
          ))}
        </div>
      )}
      {message && (
        <div className="bg-white p-3 rounded-xl shadow-md max-w-sm w-full text-center mt-4">
          <p className="text-sm">{message}</p>
        </div>
      )}
      {upcyclingIdea && (
        <div className="bg-white p-4 rounded-xl shadow-md max-w-sm w-full text-center mt-4">
          <h3 className="font-semibold" style={{ color: colors['pink-dark'] }}>Upcycling Idea:</h3>
          <p className="text-sm mt-1">{upcyclingIdea}</p>
        </div>
      )}
    </div>
  );
};

// 🤝 Volunteer Section
const VolunteerSection = () => (
  <div className="flex flex-col items-center p-4 text-center">
    <h2 className="text-2xl font-bold mb-4" style={{ color: colors['green-dark'] }}>Volunteer Opportunities</h2>
    <p className="mb-6 max-w-sm">
        Join local events and drives to contribute to a cleaner India.
    </p>
    <div className="bg-white p-6 rounded-xl shadow-md w-full max-w-md space-y-4">
      <div className="border-b border-gray-200 pb-4">
        <h3 className="text-lg font-semibold">Local Community Cleanup Drive</h3>
        <p className="text-gray-600">Join us this Saturday to help clean up the neighborhood park. All are welcome!</p>
        <p className="text-sm text-gray-500 mt-2">Date: August 20, 2025</p>
        <p className="text-sm text-gray-500">Time: 9:00 AM - 12:00 PM</p>
        <button className="green-button mt-4">Sign Up</button>
      </div>
      <div>
        <h3 className="text-lg font-semibold">Community Gardening</h3>
        <p className="text-gray-600">Help maintain the community garden and learn about sustainable farming.</p>
        <p className="text-sm text-gray-500 mt-2">Date: Every Sunday</p>
        <p className="text-sm text-gray-500">Time: 10:00 AM - 11:30 AM</p>
        <button className="green-button mt-4">Sign Up</button>
      </div>
    </div>
  </div>
);

// 📊 My Impact Component
const MyImpact = ({ points, reports, swaps, userId }) => {
  const userReports = reports.filter(r => r.reportedBy === userId);
  const userSwaps = swaps.filter(s => s.ownerId === userId); // Assuming swap items have an owner ID

  // Simulated Leaderboard and Badges
  const leaderboard = [
    { name: 'Rahul S.', points: 580 },
    { name: 'Priya K.', points: 450 },
    { name: 'You', points: points },
    { name: 'Anil V.', points: 320 },
  ].sort((a,b) => b.points - a.points);
  
  const badges = [
    { name: 'First Report', icon: '✅', unlocked: userReports.length > 0 },
    { name: 'Eco-Warrior', icon: '🏆', unlocked: points >= 50 },
    { name: 'Community Swapper', icon: '🔄', unlocked: userSwaps.length > 0 },
    { name: 'Trailblazer', icon: '🚀', unlocked: leaderboard[0]?.name === 'You' },
  ];

  const rewardItems = [
    { name: 'Discount on Eco-Friendly Products', points: 100, description: '10% off at our partner eco-store.' },
    { name: 'Donate to a Tree Plantation Drive', points: 50, description: 'Donate your points to plant a tree.' },
    { name: 'Free Compost Starter Kit', points: 200, description: 'Start your own composting at home.' }
  ];

  return (
    <div className="flex flex-col items-center p-4 text-center">
      <h2 className="text-2xl font-bold mb-4" style={{ color: colors['green-dark'] }}>My Impact</h2>
      <p className="mb-6 max-w-sm">
        See the positive change you're making in the community.
      </p>
      
      <div className="bg-white p-6 rounded-xl shadow-md w-full max-w-md space-y-4">
        <div>
          <h3 className="text-lg font-semibold" style={{ color: colors['pink-dark'] }}>Eco Points</h3>
          <p className="text-4xl font-bold" style={{ color: colors['green-dark'] }}>{points}</p>
        </div>

        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold" style={{ color: colors['pink-dark'] }}>My Badges</h3>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            {badges.map((badge, index) => (
              <span key={index} className={`p-2 rounded-full text-sm font-bold ${badge.unlocked ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                {badge.icon} {badge.name}
              </span>
            ))}
          </div>
        </div>

        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold" style={{ color: colors['pink-dark'] }}>Leaderboard</h3>
          <div className="text-left w-full mt-2 space-y-1">
            {leaderboard.map((user, index) => (
              <div key={index} className={`flex justify-between items-center p-2 rounded-lg ${user.name === 'You' ? 'bg-pink-100 font-bold' : ''}`}>
                <span>{index + 1}. {user.name}</span>
                <span>{user.points} points</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t pt-4">
          <h3 className="text-lg font-semibold" style={{ color: colors['pink-dark'] }}>Rewards Store</h3>
          <div className="w-full mt-2 space-y-2">
            {rewardItems.map((reward, index) => (
              <div key={index} className="flex justify-between items-center p-3 rounded-lg bg-gray-50">
                <div className="text-left">
                  <p className="font-semibold text-sm">{reward.name}</p>
                  <p className="text-xs text-gray-500">{reward.description}</p>
                </div>
                <button 
                  className="pink-button text-xs" 
                  disabled={points < reward.points}
                  onClick={() => alert(`You redeemed ${reward.name} for ${reward.points} points!`)}
                >
                  Redeem ({reward.points})
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// User Profile Modal
const ProfileModal = ({ profile, userId, onClose }) => {
  const [activeView, setActiveView] = useState('profile'); // 'profile' or 'manual'
  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative" style={{ backgroundColor: colors['bg-primary'] }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 text-lg">
          &times;
        </button>

        <div className="flex justify-around mb-4 border-b pb-2">
          <button onClick={() => setActiveView('profile')} className={`text-lg font-semibold ${activeView === 'profile' ? 'border-b-2 border-pink-500' : ''}`} style={{ color: colors['green-dark'] }}>
            My Profile
          </button>
          <button onClick={() => setActiveView('manual')} className={`text-lg font-semibold ${activeView === 'manual' ? 'border-b-2 border-pink-500' : ''}`} style={{ color: colors['green-dark'] }}>
            User Manual
          </button>
        </div>

        {activeView === 'profile' && profile && (
          <div className="text-center">
            <img src={profile.profileImageUrl} alt="Profile" className="w-24 h-24 rounded-full object-cover mx-auto mb-4 border-2 border-green-500" />
            <h3 className="text-xl font-bold" style={{ color: colors['green-dark'] }}>{profile.name}</h3>
            <p className="text-gray-600 mt-1">{profile.bio}</p>
            <div className="mt-4 p-4 rounded-xl shadow-inner text-left" style={{ backgroundColor: '#e8f5e9' }}>
              <p className="font-semibold" style={{ color: colors['green-dark'] }}>Your User ID:</p>
              <p className="text-xs break-all text-gray-700">{userId}</p>
            </div>
          </div>
        )}

        {activeView === 'manual' && (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-center" style={{ color: colors['green-dark'] }}>User Manual</h3>
            <p className="text-gray-700">Welcome to SwachhSeva! Here's how to use the app to make a difference:</p>
            <div>
              <p className="font-semibold" style={{ color: colors['pink-dark'] }}>📸 Report Waste</p>
              <p className="text-sm text-gray-600">Upload a photo of garbage, and our system will automatically capture your location and analyze the waste. The report will be submitted automatically.</p>
            </div>
            <div>
              <p className="font-semibold" style={{ color: colors['pink-dark'] }}>📝 Track Reports</p>
              <p className="text-sm text-gray-600">Track the status of your submitted reports and see the positive impact you're making in your community.</p>
            </div>
            <div>
              <p className="font-semibold" style={{ color: colors['pink-dark'] }}>♻️ Swap Hub</p>
              <p className="text-sm text-gray-600">Reduce waste by swapping or giving away items you no longer need. Connect with community members and find new treasures. You can even get AI suggestions for upcycling!</p>
            </div>
            <div>
              <p className="font-semibold" style={{ color: colors['pink-dark'] }}>🤝 Volunteer</p>
              <p className="text-sm text-gray-600">Find local cleanup drives and community events. Get involved and help make your area cleaner and greener.</p>
            </div>
            <div>
              <p className="font-semibold" style={{ color: colors['pink-dark'] }}>📊 My Impact</p>
              <p className="text-sm text-gray-600">Track your personal environmental impact. See your Eco Points, check your leaderboard rank, earn badges, and redeem rewards.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
