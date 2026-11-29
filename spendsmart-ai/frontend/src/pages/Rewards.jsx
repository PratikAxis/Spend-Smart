import { useState, useEffect } from 'react';
import { useTransactions } from '../context/TransactionContext';
import api from '../services/api';
import {
  Gift,
  Sparkles,
  QrCode,
  Award,
  History as HistoryIcon,
  ArrowUpRight,
  Tag,
  Check,
  Copy,
  RotateCw,
  Lock,
  UserCheck,
  Percent,
  Flame,
  Layers,
  Building2,
  BadgeAlert,
  Loader2,
  Upload,
  Link as LinkIcon
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const Rewards = () => {
  const { transactions: mainTxns, fetchTransactions } = useTransactions();

  // Subsystem States
  const [loading, setLoading] = useState(true);
  const [claimLoading, setClaimLoading] = useState(false);
  const [spinLoading, setSpinLoading] = useState(false);
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('explore'); // explore, redeem, analytics, history
  
  // Data States
  const [rewardPoints, setRewardPoints] = useState(0);
  const [userTier, setUserTier] = useState('Bronze');
  const [nextTier, setNextTier] = useState('Silver');
  const [pointsNeeded, setPointsNeeded] = useState(300);
  const [partners, setPartners] = useState([]);
  const [history, setHistory] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [recommendations, setRecommendations] = useState('');
  const [analytics, setAnalytics] = useState(null);
  
  // Modal States
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [activePartner, setActivePartner] = useState(null);
  const [claimMethod, setClaimMethod] = useState('qr'); // qr, manual, bill
  const [billAmount, setBillAmount] = useState('');
  const [manualTxnId, setManualTxnId] = useState('');
  const [ocrScanning, setOcrScanning] = useState(false);
  const [ocrResult, setOcrResult] = useState(null);
  const [qrScanning, setQrScanning] = useState(false);
  const [showSpinModal, setShowSpinModal] = useState(false);
  const [spinAngle, setSpinAngle] = useState(0);
  const [spinResult, setSpinResult] = useState(null);
  const [copiedCouponId, setCopiedCouponId] = useState(null);

  // Tab Filtering for Brands
  const [brandFilter, setBrandFilter] = useState('all'); // all, local, national

  // Daily Streak Demo
  const streakDays = [
    { day: 'Mon', active: true, points: 5 },
    { day: 'Tue', active: true, points: 5 },
    { day: 'Wed', active: true, points: 5 },
    { day: 'Thu', active: true, points: 5 },
    { day: 'Fri', active: false, points: 10 },
    { day: 'Sat', active: false, points: 10 },
    { day: 'Sun', active: false, points: 25 },
  ];

  // Point Redeeming Offers
  const redeemOffers = [
    { id: 100, title: '₹50 Discount Coupon', cost: 100, desc: 'Flat ₹50 off on next purchase', icon: Tag, color: 'from-blue-500 to-indigo-500' },
    { id: 250, title: 'Free Cold Coffee', cost: 250, desc: 'Voucher for free custom beverage', icon: Gift, color: 'from-amber-500 to-orange-500' },
    { id: 500, title: 'Buy 1 Get 1 Combo', cost: 500, desc: 'BOGO voucher on student main meals', icon: Percent, color: 'from-purple-500 to-pink-500' },
    { id: 1000, title: 'Premium Student Pass', cost: 1000, desc: '3 months premium analytics and zero fees', icon: Award, color: 'from-yellow-500 to-rose-500' }
  ];

  const fetchRewardsData = async () => {
    try {
      setLoading(true);
      const partnersRes = await api.get('/rewards/partners');
      setPartners(partnersRes.data);

      const historyRes = await api.get('/rewards/history');
      setRewardPoints(historyRes.data.reward_points);
      setUserTier(historyRes.data.user_tier);
      setNextTier(historyRes.data.next_tier);
      setPointsNeeded(historyRes.data.points_needed);
      setHistory(historyRes.data.transactions);
      setCoupons(historyRes.data.coupons);

      const recommendationsRes = await api.get('/rewards/recommendations');
      setRecommendations(recommendationsRes.data.recommendations);

      const analyticsRes = await api.get('/rewards/analytics');
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error('Failed to load rewards dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchRewardsData();
    fetchTransactions(); // fetch ledger history for linking purchases
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Claim Points submit
  const handleClaimPoints = async () => {
    if (!billAmount || isNaN(billAmount) || parseFloat(billAmount) <= 0) {
      alert('Please enter a valid bill amount');
      return;
    }
    try {
      setClaimLoading(true);
      const res = await api.post('/rewards/claim', {
        partner_id: activePartner.id,
        amount: parseFloat(billAmount),
        verification_method: claimMethod
      });
      if (res.data.success) {
        setRewardPoints(res.data.total_points);
        setUserTier(res.data.user_tier);
        setShowClaimModal(false);
        setBillAmount('');
        // Refresh history
        const historyRes = await api.get('/rewards/history');
        setHistory(historyRes.data.transactions);
        setPointsNeeded(historyRes.data.points_needed);
        setNextTier(historyRes.data.next_tier);
        alert(`Successfully claimed ${res.data.points_earned} points!`);
      }
    } catch (error) {
      console.error('Failed to claim points:', error);
      alert('Error claiming points. Please try again.');
    } finally {
      setClaimLoading(false);
    }
  };

  // QR Code Simulation scan
  const runQRScannerSimulation = () => {
    setQrScanning(true);
    setTimeout(() => {
      setQrScanning(false);
      const randomAmount = Math.floor(80 + Math.random() * 250);
      setBillAmount(randomAmount.toString());
      setClaimMethod('qr');
      alert(`QR Code successfully scanned! Extracted Bill Amount: ₹${randomAmount}`);
    }, 2500);
  };

  // Receipt OCR scan simulation
  const runOCRSimulation = () => {
    setOcrScanning(true);
    setOcrResult(null);
    setTimeout(() => {
      setOcrScanning(false);
      const randomAmount = Math.floor(100 + Math.random() * 400);
      setBillAmount(randomAmount.toString());
      setClaimMethod('bill');
      setOcrResult({
        store: activePartner.name,
        amount: randomAmount,
        date: new Date().toLocaleDateString('en-IN'),
        items: [
          { name: 'Student Combo Pack', price: randomAmount - 40 },
          { name: 'Extra Beverage', price: 40 }
        ]
      });
    }, 3000);
  };

  // Spin Wheel Game
  const runSpinWheel = () => {
    if (spinLoading) return;
    setSpinLoading(true);
    setSpinResult(null);

    // Dynamic rotation angle between 1440 and 3600 deg
    const degrees = 1440 + Math.floor(Math.random() * 2160);
    setSpinAngle(degrees);

    setTimeout(async () => {
      setSpinLoading(false);
      // Select prize based on landing sector
      const prizes = [10, 20, 50, 15, 30, 100];
      const selectedPrize = prizes[Math.floor(Math.random() * prizes.length)];
      setSpinResult(selectedPrize);

      try {
        // Claim the spin prize as points
        const mockPartner = partners[0] || { id: 1 };
        await api.post('/rewards/claim', {
          partner_id: mockPartner.id,
          amount: 0,
          verification_method: `Spin Wheel Prize (${selectedPrize} pts)`
        });
        
        // Refresh dashboard data
        const historyRes = await api.get('/rewards/history');
        setRewardPoints(historyRes.data.reward_points);
        setUserTier(historyRes.data.user_tier);
        setHistory(historyRes.data.transactions);
        setPointsNeeded(historyRes.data.points_needed);
      } catch (error) {
        console.error('Failed to claim spin wheel prize:', error);
      }
    }, 4000);
  };

  // Coupon Redemption
  const handleRedeemOffer = async (offerId) => {
    const offer = redeemOffers.find(o => o.id === offerId);
    if (rewardPoints < offer.cost) {
      alert('Insufficient points to redeem this offer!');
      return;
    }

    try {
      setRedeemLoading(true);
      const res = await api.post('/rewards/redeem', { offer_id: offerId });
      if (res.data.success) {
        setRewardPoints(res.data.remaining_points);
        // Refresh coupons & transactions
        const historyRes = await api.get('/rewards/history');
        setCoupons(historyRes.data.coupons);
        setHistory(historyRes.data.transactions);
        setPointsNeeded(historyRes.data.points_needed);
        setUserTier(historyRes.data.user_tier);
        alert(`Successfully redeemed points for: ${res.data.offer_value}! Coupon Code revealed.`);
      }
    } catch (error) {
      console.error('Failed to redeem points:', error);
      alert('Error redeeming points. Please try again.');
    } finally {
      setRedeemLoading(false);
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedCouponId(id);
    setTimeout(() => setCopiedCouponId(null), 2000);
  };

  // Filter partners
  const filteredPartners = partners.filter(p => {
    if (brandFilter === 'local') {
      return p.category.toLowerCase().includes('local');
    } else if (brandFilter === 'national') {
      return !p.category.toLowerCase().includes('local');
    }
    return true;
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-white animate-pulse">
        <Loader2 className="h-10 w-10 text-accent animate-spin mb-4" />
        <h3 className="text-sm font-bold uppercase tracking-widest text-textgrey">Loading Rewards System...</h3>
      </div>
    );
  }

  // Get color values for active user tier
  const getTierDetails = (tier) => {
    switch (tier.toLowerCase()) {
      case 'gold':
        return { color: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30', badge: 'Gold Star' };
      case 'silver':
        return { color: 'text-slate-300 bg-slate-300/10 border-slate-300/30', badge: 'Silver Pro' };
      default:
        return { color: 'text-amber-600 bg-amber-600/10 border-amber-600/30', badge: 'Bronze Basic' };
    }
  };

  const tierMeta = getTierDetails(userTier);

  return (
    <div className="space-y-6 text-white font-sans max-w-7xl mx-auto w-full pb-10">
      
      {/* --- HEADER --- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
            Student Rewards Ecosystem
            <Sparkles className="h-6 w-6 text-accent animate-pulse" />
          </h1>
          <p className="text-xs text-textgrey mt-1">Visit partners, claim points, and unlock exclusive discounts.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('explore')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'explore' ? 'bg-accent text-darkbg shadow-lg shadow-accent/20' : 'bg-cardbg text-textgrey hover:text-white border border-bordergrey/40'
            }`}
          >
            Marketplace
          </button>
          <button
            onClick={() => setActiveTab('redeem')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'redeem' ? 'bg-accent text-darkbg shadow-lg shadow-accent/20' : 'bg-cardbg text-textgrey hover:text-white border border-bordergrey/40'
            }`}
          >
            Redeem Store
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'analytics' ? 'bg-accent text-darkbg shadow-lg shadow-accent/20' : 'bg-cardbg text-textgrey hover:text-white border border-bordergrey/40'
            }`}
          >
            Business Analytics
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeTab === 'history' ? 'bg-accent text-darkbg shadow-lg shadow-accent/20' : 'bg-cardbg text-textgrey hover:text-white border border-bordergrey/40'
            }`}
          >
            History
          </button>
        </div>
      </div>

      {/* --- DASHBOARD STATS CARD --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Fintech Points Card */}
        <div className="bg-gradient-to-tr from-indigo-900 to-purple-900 border border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden group lg:col-span-2">
          <div className="absolute top-0 right-0 h-40 w-40 bg-accent/5 rounded-bl-full pointer-events-none" />
          
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-300">Total Balance</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-4xl sm:text-5xl font-black text-white tracking-tight animate-bounce">{rewardPoints}</span>
                <span className="text-xs font-bold text-accent">Points</span>
              </div>
            </div>
            <div className={`px-3 py-1.5 rounded-2xl border text-xs font-black flex items-center gap-1.5 ${tierMeta.color}`}>
              <Award className="h-4 w-4" />
              {userTier} Tier ({tierMeta.badge})
            </div>
          </div>

          {/* Tier Progress Bar */}
          <div className="mt-8 space-y-2">
            <div className="flex justify-between text-[11px] font-bold text-indigo-200">
              <span>Next Level: {nextTier}</span>
              {nextTier !== 'Max Tier reached' && (
                <span>{pointsNeeded} points needed</span>
              )}
            </div>
            <div className="w-full bg-indigo-950/80 h-3 rounded-full overflow-hidden border border-indigo-500/10">
              <div 
                className="h-full bg-gradient-to-r from-accent to-pink-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, (rewardPoints / (rewardPoints + pointsNeeded)) * 100)}%` }}
              />
            </div>
          </div>

          {/* Spin Wheel and Claim Launcher */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => setShowSpinModal(true)}
              className="flex-1 py-3 px-4 bg-accent hover:bg-accent/90 text-darkbg rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-accent/15"
            >
              <RotateCw className="h-4 w-4 animate-spin-slow" />
              Daily Spin Wheel
            </button>
            <button
              onClick={() => {
                setActivePartner(partners[0]);
                setShowClaimModal(true);
              }}
              className="flex-1 py-3 px-4 bg-white hover:bg-slate-100 text-indigo-950 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all"
            >
              <QrCode className="h-4 w-4" />
              Claim Points
            </button>
          </div>
        </div>

        {/* Daily Streak Card */}
        <div className="bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-sm flex items-center gap-1.5">
                Daily Streaks
                <Flame className="h-4.5 w-4.5 text-orange-500" />
              </h3>
              <span className="text-[10px] text-accent bg-accent/15 border border-accent/25 px-2 py-0.5 rounded-full font-bold">4 Day Streak</span>
            </div>
            <p className="text-[11px] text-textgrey mb-6">Open the app daily to claim bonus streaks points.</p>
          </div>

          <div className="flex justify-between gap-1 mt-2">
            {streakDays.map((s, idx) => (
              <div key={idx} className="flex flex-col items-center gap-2 flex-1">
                <div className={`h-8 w-8 sm:h-9 sm:w-9 rounded-2xl flex items-center justify-center border font-bold text-xs transition-all ${
                  s.active 
                    ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' 
                    : 'bg-darkbg/45 border-bordergrey/30 text-textgrey'
                }`}>
                  {s.points}
                </div>
                <span className="text-[10px] text-textgrey">{s.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* --- AI SMART RECOMMENDATIONS --- */}
      {recommendations && (
        <div className="bg-gradient-to-r from-accent/5 via-accent/10 to-transparent border border-accent/20 rounded-3xl p-5 shadow-sm relative overflow-hidden flex items-start gap-4">
          <div className="h-10 w-10 rounded-2xl bg-accent/20 border border-accent/35 flex items-center justify-center flex-shrink-0">
            <Sparkles className="h-5 w-5 text-accent animate-pulse" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase text-accent tracking-wide leading-none">AI Smart Recommendation</h4>
            <div className="text-xs text-indigo-100 mt-2 leading-relaxed whitespace-pre-line">
              {recommendations}
            </div>
          </div>
        </div>
      )}

      {/* --- EXPLORE TAB VIEWS --- */}
      {activeTab === 'explore' && (
        <div className="space-y-6">
          
          {/* Brand Filter */}
          <div className="flex justify-between items-center border-b border-bordergrey/30 pb-4">
            <h3 className="font-extrabold text-lg flex items-center gap-2">
              Partnered Outlets
              <Building2 className="h-5 w-5 text-indigo-400" />
            </h3>
            <div className="flex gap-1.5 p-1 bg-darkbg/80 border border-bordergrey/40 rounded-xl">
              {['all', 'local', 'national'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setBrandFilter(filter)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all duration-200 ${
                    brandFilter === filter ? 'bg-accent text-darkbg' : 'text-textgrey hover:text-white'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {/* Grid of Partners */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPartners.map(partner => (
              <div 
                key={partner.id} 
                className="bg-cardbg border border-bordergrey/80 rounded-3xl p-5 hover:border-accent/40 shadow-lg relative overflow-hidden flex flex-col justify-between group transition-all duration-200"
              >
                <div>
                  {/* Partner Header */}
                  <div className="flex justify-between items-start">
                    <div className="h-12 w-12 rounded-2xl bg-darkbg border border-bordergrey/65 flex items-center justify-center font-bold text-accent text-lg shadow-inner group-hover:scale-105 transition-all">
                      {partner.name.charAt(0)}
                    </div>
                    <span className="text-[9px] font-bold text-textgrey bg-darkbg border border-bordergrey/30 px-2 py-0.75 rounded-full">
                      {partner.location}
                    </span>
                  </div>

                  {/* Body details */}
                  <div className="mt-4 space-y-1">
                    <h4 className="font-extrabold text-md text-white group-hover:text-accent transition-colors">{partner.name}</h4>
                    <p className="text-[10px] text-textgrey font-semibold uppercase">{partner.category}</p>
                    <p className="text-xs text-slate-300 mt-2 font-medium">{partner.offer_desc}</p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-bordergrey/20">
                  <div className="flex justify-between items-center text-[10px] font-bold text-accent mb-4">
                    <span>Reward Rate:</span>
                    <span>{partner.reward_rate}</span>
                  </div>
                  {partner.student_special && (
                    <div className="bg-accent/5 border border-accent/15 rounded-xl p-2.5 text-[10px] text-accent/80 font-bold mb-4">
                      ⭐ Special: {partner.student_special}
                    </div>
                  )}
                  <button
                    onClick={() => {
                      setActivePartner(partner);
                      setShowClaimModal(true);
                    }}
                    className="w-full py-2.5 bg-darkbg hover:bg-accent text-white hover:text-darkbg rounded-xl text-xs font-bold transition-all border border-bordergrey/40 hover:border-transparent flex items-center justify-center gap-1.5"
                  >
                    Claim Points
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- REDEEM TAB VIEW --- */}
      {activeTab === 'redeem' && (
        <div className="space-y-6">
          <div className="border-b border-bordergrey/30 pb-4">
            <h3 className="font-extrabold text-lg flex items-center gap-2">
              Claim Offers & Rewards
              <Tag className="h-5 w-5 text-indigo-400" />
            </h3>
            <p className="text-xs text-textgrey mt-0.5">Use your accumulated points to unlock voucher codes.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {redeemOffers.map(offer => {
              const Icon = offer.icon;
              const isLocked = rewardPoints < offer.cost;
              return (
                <div 
                  key={offer.id} 
                  className={`bg-cardbg border ${
                    isLocked ? 'border-bordergrey/50 opacity-75' : 'border-bordergrey/90 hover:border-accent/40 shadow-xl'
                  } rounded-3xl p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-200`}
                >
                  <div className={`absolute top-0 right-0 h-12 w-12 bg-gradient-to-bl ${offer.color} opacity-20 rounded-bl-full`} />
                  
                  <div>
                    <div className={`h-10 w-10 rounded-2xl bg-gradient-to-tr ${offer.color} flex items-center justify-center text-white mb-4`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h4 className="font-black text-sm text-white">{offer.title}</h4>
                    <p className="text-[11px] text-textgrey mt-1">{offer.desc}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-bordergrey/10">
                    <div className="flex justify-between items-baseline mb-4">
                      <span className="text-[10px] text-textgrey font-bold uppercase">Cost:</span>
                      <span className="text-lg font-black text-white">{offer.cost} <span className="text-[10px] text-accent">pts</span></span>
                    </div>

                    <button
                      disabled={isLocked || redeemLoading}
                      onClick={() => handleRedeemOffer(offer.id)}
                      className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                        isLocked 
                          ? 'bg-darkbg/45 text-textgrey border border-bordergrey/20 cursor-not-allowed'
                          : 'bg-accent hover:bg-accent/90 text-darkbg shadow-md shadow-accent/15'
                      }`}
                    >
                      {isLocked ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Locked
                        </>
                      ) : (
                        <>
                          Claim Voucher
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Claimed Coupons Voucher Shelf */}
          {coupons.length > 0 && (
            <div className="mt-10 bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-md space-y-6">
              <div>
                <h4 className="font-extrabold text-md flex items-center gap-1.5">
                  Your Voucher Drawer
                  <UserCheck className="h-5 w-5 text-accent" />
                </h4>
                <p className="text-xs text-textgrey mt-0.5">Vouchers and promo codes you have active.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {coupons.map(coupon => (
                  <div 
                    key={coupon.id}
                    className="p-4 bg-darkbg border border-dashed border-bordergrey hover:border-accent rounded-2xl flex flex-col justify-between gap-3 relative transition-all"
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold text-accent uppercase bg-accent/15 px-2 py-0.5 rounded">VOUCHER ACTIVE</span>
                        <span className="text-[9px] text-textgrey">{coupon.created_at}</span>
                      </div>
                      <h5 className="font-extrabold text-sm text-white pt-1">{coupon.offer_value}</h5>
                      <p className="text-[10px] text-textgrey font-medium">Valid at partner outlets</p>
                    </div>

                    <div className="flex justify-between items-center bg-cardbg p-2 rounded-xl mt-2 border border-bordergrey/40">
                      <code className="text-xs font-mono font-black text-indigo-300">{coupon.code}</code>
                      <button
                        onClick={() => copyToClipboard(coupon.code, coupon.id)}
                        className="text-textgrey hover:text-white p-1 hover:bg-darkbg rounded-lg transition-all"
                      >
                        {copiedCouponId === coupon.id ? (
                          <Check className="h-4 w-4 text-successGreen" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* --- BUSINESS ANALYTICS VIEW --- */}
      {activeTab === 'analytics' && analytics && (
        <div className="space-y-6">
          <div className="border-b border-bordergrey/30 pb-4">
            <h3 className="font-extrabold text-lg flex items-center gap-2">
              Business Intelligence & Partner Analytics
              <Layers className="h-5 w-5 text-indigo-400" />
            </h3>
            <p className="text-xs text-textgrey mt-0.5">Overview of brand engagement, point distribution, and redemption rates.</p>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Top Franchise Outlet</span>
              <span className="text-2xl font-black text-accent mt-3 block">{analytics.top_brand}</span>
              <p className="text-[10px] text-textgrey mt-2">Highest college student visit frequency</p>
            </div>
            <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Total Points Awarded</span>
              <span className="text-2xl font-black text-white mt-3 block">{analytics.total_points_distributed_college.toLocaleString()}</span>
              <p className="text-[10px] text-textgrey mt-2">Distributed points across campus cohort</p>
            </div>
            <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Average Coupon Claim Rate</span>
              <span className="text-2xl font-black text-white mt-3 block">{analytics.average_redemption_rate}</span>
              <p className="text-[10px] text-textgrey mt-2">Voucher usage percent of generated coupons</p>
            </div>
            <div className="bg-cardbg border border-bordergrey/80 rounded-2xl p-5 shadow-lg relative overflow-hidden">
              <span className="text-xs font-semibold text-textgrey uppercase tracking-wider block">Top Redeemed Offer</span>
              <span className="text-2xl font-black text-accent mt-3 block">{analytics.most_redeemed_value}</span>
              <p className="text-[10px] text-textgrey mt-2">Preferred item by student demographic</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Top Brands Chart */}
            <div className="bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-md">
              <h4 className="font-extrabold text-sm text-white mb-1">Franchise Student Redeeming Frequency</h4>
              <p className="text-xs text-textgrey mb-6">Total number of visits recorded per partner</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.brand_redemptions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#232836" />
                    <XAxis dataKey="name" stroke="#6366f1" fontSize={10} />
                    <YAxis stroke="#6366f1" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#161920', border: '1px solid #232836', color: '#fff' }} />
                    <Bar dataKey="redemptions" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Trends Chart */}
            <div className="bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-md">
              <h4 className="font-extrabold text-sm text-white mb-1">Ecosystem Point Circulation Trends</h4>
              <p className="text-xs text-textgrey mb-6">Points earned vs points redeemed monthly</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.monthly_trends}>
                    <defs>
                      <linearGradient id="colorEarned" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorRedeemed" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ec4899" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#232836" />
                    <XAxis dataKey="month" stroke="#6366f1" fontSize={10} />
                    <YAxis stroke="#6366f1" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#161920', border: '1px solid #232836', color: '#fff' }} />
                    <Area type="monotone" dataKey="pointsEarned" stroke="#6366f1" fillOpacity={1} fill="url(#colorEarned)" />
                    <Area type="monotone" dataKey="pointsRedeemed" stroke="#ec4899" fillOpacity={1} fill="url(#colorRedeemed)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* --- REWARD HISTORY LOG TAB --- */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div className="border-b border-bordergrey/30 pb-4">
            <h3 className="font-extrabold text-lg flex items-center gap-2">
              Reward Points Ledger
              <HistoryIcon className="h-5 w-5 text-indigo-400" />
            </h3>
            <p className="text-xs text-textgrey mt-0.5">Chronological record of points earned and redeemed.</p>
          </div>

          <div className="bg-cardbg border border-bordergrey/80 rounded-3xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-bordergrey/40 text-[10px] font-black uppercase text-indigo-300 bg-darkbg/50">
                    <th className="py-4 px-6">Description</th>
                    <th className="py-4 px-6">Partner</th>
                    <th className="py-4 px-6">Method / Type</th>
                    <th className="py-4 px-6">Date</th>
                    <th className="py-4 px-6 text-right">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordergrey/20 text-xs">
                  {history.length > 0 ? (
                    history.map(item => (
                      <tr key={item.id} className="hover:bg-darkbg/30 transition-colors">
                        <td className="py-4 px-6 font-bold text-white">{item.description}</td>
                        <td className="py-4 px-6 text-slate-300 font-semibold">{item.partner_name || 'N/A'}</td>
                        <td className="py-4 px-6">
                          <span className={`px-2 py-0.75 rounded-full text-[9px] font-black uppercase ${
                            item.transaction_type === 'earn' 
                              ? 'bg-successGreen/10 text-successGreen border border-successGreen/25' 
                              : 'bg-dangerRed/10 text-dangerRed border border-dangerRed/25'
                          }`}>
                            {item.transaction_type}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-textgrey">{item.timestamp}</td>
                        <td className={`py-4 px-6 text-right font-black text-sm ${
                          item.points > 0 ? 'text-successGreen' : 'text-dangerRed'
                        }`}>
                          {item.points > 0 ? `+${item.points}` : item.points}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-12 text-center text-textgrey">
                        <BadgeAlert className="h-8 w-8 mx-auto mb-2 text-textgrey opacity-60" />
                        <h4 className="font-bold text-white">No history yet!</h4>
                        <p className="text-[10px] mt-0.5">Visit partnered stores to claim points.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- CLAIM POINTS MODAL --- */}
      {showClaimModal && activePartner && (
        <div className="fixed inset-0 bg-darkbg/85 backdrop-blur-md flex items-center justify-center p-6 z-50 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-2xl space-y-6 relative max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
                Claim Points at {activePartner.name}
                <Sparkles className="h-5 w-5 text-accent" />
              </h3>
              <p className="text-xs text-textgrey mt-0.5">Select a method to verify your purchase and claim points.</p>
            </div>

            {/* Methods Selection Tabs */}
            <div className="grid grid-cols-3 gap-2 bg-darkbg/50 p-1 rounded-2xl border border-bordergrey/40">
              <button
                onClick={() => { setClaimMethod('qr'); setOcrResult(null); }}
                className={`py-2 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-1.5 transition-all ${
                  claimMethod === 'qr' ? 'bg-accent text-darkbg' : 'text-textgrey hover:text-white'
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                Scan QR
              </button>
              <button
                onClick={() => { setClaimMethod('bill'); setOcrResult(null); }}
                className={`py-2 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-1.5 transition-all ${
                  claimMethod === 'bill' ? 'bg-accent text-darkbg' : 'text-textgrey hover:text-white'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                OCR Receipt
              </button>
              <button
                onClick={() => { setClaimMethod('manual'); setOcrResult(null); }}
                className={`py-2 rounded-xl text-[10px] font-black uppercase flex items-center justify-center gap-1.5 transition-all ${
                  claimMethod === 'manual' ? 'bg-accent text-darkbg' : 'text-textgrey hover:text-white'
                }`}
              >
                <LinkIcon className="h-3.5 w-3.5" />
                Link Spend
              </button>
            </div>

            {/* --- MOCK SCANNER COMPONENT --- */}
            {claimMethod === 'qr' && (
              <div className="space-y-4">
                <div className="border border-bordergrey/80 rounded-2xl p-5 flex flex-col items-center justify-center bg-darkbg/40 relative overflow-hidden h-48">
                  {qrScanning ? (
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="h-10 w-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs font-bold text-accent animate-pulse uppercase tracking-wider">Connecting to Outlet Camera...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center space-y-4">
                      <div className="p-4 bg-accent/10 border border-accent/30 rounded-2xl text-accent relative group-hover:scale-105 transition-all">
                        <QrCode className="h-8 w-8" />
                        {/* Glowing corners scan decoration */}
                        <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-accent" />
                        <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-accent" />
                        <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-accent" />
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-accent" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-white">Scan Outlet Bill QR Code</h4>
                        <p className="text-[10px] text-textgrey mt-0.5">Align the QR code on the payment receipt inside frame</p>
                      </div>
                    </div>
                  )}
                </div>
                {!qrScanning && (
                  <button
                    onClick={runQRScannerSimulation}
                    className="w-full py-3 bg-accent hover:bg-accent/90 text-darkbg font-black rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    Simulate Live QR Camera Scan
                  </button>
                )}
              </div>
            )}

            {/* --- MOCK OCR BILL UPLOAD --- */}
            {claimMethod === 'bill' && (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-bordergrey/80 hover:border-accent/40 rounded-2xl p-5 flex flex-col items-center justify-center bg-darkbg/40 relative overflow-hidden min-h-48 text-center">
                  {ocrScanning ? (
                    <div className="flex flex-col items-center justify-center space-y-3 w-full px-10">
                      <div className="w-full bg-indigo-950 h-2.5 rounded-full overflow-hidden border border-indigo-500/25 relative">
                        <div className="h-full bg-accent rounded-full animate-progress duration-3000" style={{ width: '100%' }} />
                      </div>
                      <span className="text-[10px] font-black text-accent uppercase tracking-widest animate-pulse mt-2">AI Analyzing Receipt OCR...</span>
                    </div>
                  ) : ocrResult ? (
                    <div className="w-full space-y-3 text-left">
                      <div className="flex justify-between items-center text-xs border-b border-bordergrey/20 pb-2">
                        <span className="text-accent font-black">OCR SUCCESS</span>
                        <span className="text-textgrey">{ocrResult.date}</span>
                      </div>
                      <div className="text-xs font-bold space-y-1">
                        <p className="text-white">Store: <span className="text-slate-300">{ocrResult.store}</span></p>
                        <p className="text-white">Extracted Total: <span className="text-accent">₹{ocrResult.amount}</span></p>
                      </div>
                      <div className="bg-darkbg/80 p-3 rounded-xl border border-bordergrey/30 space-y-1.5">
                        <span className="text-[9px] font-bold text-textgrey uppercase tracking-wider block">Line Items</span>
                        {ocrResult.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-[10px] font-bold text-slate-300">
                            <span>{item.name}</span>
                            <span>₹{item.price}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <Upload className="h-8 w-8 text-textgrey" />
                      <div>
                        <h4 className="text-xs font-black text-white">Drag and drop purchase bill image</h4>
                        <p className="text-[10px] text-textgrey mt-0.5">Supports PNG, JPG (Max 5MB)</p>
                      </div>
                    </div>
                  )}
                </div>
                {!ocrScanning && !ocrResult && (
                  <button
                    onClick={runOCRSimulation}
                    className="w-full py-3 bg-accent hover:bg-accent/90 text-darkbg font-black rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    Simulate OCR Bill Upload & Scan
                  </button>
                )}
              </div>
            )}

            {/* --- MANUAL TRANSACTION LINKING --- */}
            {claimMethod === 'manual' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-indigo-300 tracking-wider">Select Recent Purchase to Link</label>
                  <select
                    value={manualTxnId}
                    onChange={(e) => {
                      setManualTxnId(e.target.value);
                      const selected = mainTxns.find(t => t.id.toString() === e.target.value);
                      if (selected) {
                        setBillAmount(selected.amount.toString());
                      }
                    }}
                    className="w-full px-4 py-3 bg-darkbg border border-bordergrey/80 rounded-2xl text-xs font-semibold focus:outline-none focus:border-accent text-white"
                  >
                    <option value="">-- Choose Transaction --</option>
                    {mainTxns.filter(t => t.type === 'expense').slice(0, 8).map(t => (
                      <option key={t.id} value={t.id}>
                        {t.date} • {t.notes || t.category} (₹{t.amount})
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-[10px] text-textgrey">
                  Linking a transaction directly verifies it on your ledger. Double claims on the same transaction will be automatically flagged.
                </p>
              </div>
            )}

            {/* Bill Amount Input & Submit */}
            <div className="space-y-4 border-t border-bordergrey/20 pt-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-indigo-300 tracking-wider">Verify Purchase Amount (INR)</label>
                <input
                  type="number"
                  placeholder="e.g. 150"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  className="w-full px-4 py-3 bg-darkbg border border-bordergrey/80 rounded-2xl text-xs font-semibold focus:outline-none focus:border-accent text-white"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowClaimModal(false)}
                  className="flex-1 py-3 bg-darkbg hover:bg-slate-900 border border-bordergrey/60 text-white font-bold rounded-2xl text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  disabled={claimLoading}
                  onClick={handleClaimPoints}
                  className="flex-1 py-3 bg-accent hover:bg-accent/90 text-darkbg font-black rounded-2xl text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  {claimLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Submit Claim
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* --- SPIN WHEEL GAME MODAL --- */}
      {showSpinModal && (
        <div className="fixed inset-0 bg-darkbg/90 backdrop-blur-md flex items-center justify-center p-6 z-50 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-cardbg border border-bordergrey/80 rounded-3xl p-6 shadow-2xl space-y-6 relative text-center">
            
            {/* Header */}
            <div>
              <h3 className="text-lg font-black text-white flex items-center justify-center gap-1.5">
                Campus Daily Spin Wheel
                <Flame className="h-5 w-5 text-orange-500 animate-pulse" />
              </h3>
              <p className="text-xs text-textgrey mt-0.5">Spin the wheel to win bonus student reward points.</p>
            </div>

            {/* Spin Wheel Graphic */}
            <div className="relative h-60 w-60 mx-auto flex items-center justify-center my-6">
              {/* Pin indicator */}
              <div className="absolute -top-1 z-10 w-4 h-6 bg-accent border border-darkbg rounded-full shadow-md" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }} />
              
              <div 
                className="h-full w-full rounded-full border-4 border-accent bg-darkbg relative overflow-hidden transition-all duration-4000 ease-out"
                style={{ 
                  transform: `rotate(${spinAngle}deg)`,
                  backgroundImage: 'conic-gradient(#6366f1 0deg 60deg, #1e1b4b 60deg 120deg, #ec4899 120deg 180deg, #311042 180deg 240deg, #10b981 240deg 300deg, #064e3b 300deg 360deg)'
                }}
              >
                {/* Visual Segment texts inside circle */}
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white pointer-events-none">
                  <span className="absolute transform translate-y-16 rotate-0">10 Pts</span>
                  <span className="absolute transform -translate-y-16 rotate-180">20 Pts</span>
                  <span className="absolute transform translate-x-16 rotate-90">50 Pts</span>
                  <span className="absolute transform -translate-x-16 -rotate-90">15 Pts</span>
                  <span className="absolute transform translate-x-12 translate-y-12 rotate-45">30 Pts</span>
                  <span className="absolute transform -translate-x-12 -translate-y-12 -rotate-135">100 Pts</span>
                </div>
              </div>

              {/* Central spin clicker */}
              <button
                disabled={spinLoading}
                onClick={runSpinWheel}
                className="absolute h-16 w-16 bg-white hover:bg-slate-100 text-indigo-950 border-4 border-accent rounded-full font-black text-xs shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all z-20 cursor-pointer disabled:opacity-50"
              >
                {spinLoading ? 'Spinning...' : 'SPIN'}
              </button>
            </div>

            {/* Spin Prize Result */}
            {spinResult && (
              <div className="bg-accent/10 border border-accent/30 rounded-2xl p-4 text-center animate-in zoom-in duration-300">
                <span className="text-xs font-black uppercase text-accent tracking-wider block">CONGRATULATIONS!</span>
                <span className="text-2xl font-black text-white mt-1 block">Won +{spinResult} Reward Points!</span>
                <p className="text-[10px] text-textgrey mt-1">Points have been added to your ledger balance.</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="pt-4 border-t border-bordergrey/20">
              <button
                disabled={spinLoading}
                onClick={() => { setShowSpinModal(false); setSpinResult(null); }}
                className="w-full py-3 bg-darkbg hover:bg-slate-900 border border-bordergrey/65 text-white font-bold rounded-2xl text-xs transition-all"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Rewards;
