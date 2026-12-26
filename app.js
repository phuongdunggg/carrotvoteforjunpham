import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import {
            getAuth,
            setPersistence,
            browserLocalPersistence,           
            onAuthStateChanged,
            signInAnonymously,
            GoogleAuthProvider,
            signInWithPopup,
            createUserWithEmailAndPassword,
            signInWithEmailAndPassword,
            updateProfile,
            sendPasswordResetEmail,
            signOut
        } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
        import {
            initializeFirestore,
            collection,
            doc,
            getDoc,
            getDocs,    
            addDoc,
            setDoc,
            updateDoc,
            deleteDoc,
            onSnapshot,
            increment
        } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

        // =========================================================================
        // 1. CẤU HÌNH FIREBASE (QUYỀN ADMIN XÁC THỰC BẢO MẬT QUA FIRESTORE UID)
        // =========================================================================
        const fallbackFirebaseConfig = {
            apiKey: "AIzaSyBAZBruJBKOMDuYk8ZCXZZN4aomqtRWeiQ",
            authDomain: "carrotvoteforjunpham-7df37.firebaseapp.com",
            projectId: "carrotvoteforjunpham-7df37",
            storageBucket: "carrotvoteforjunpham-7df37.firebasestorage.app",
            messagingSenderId: "300390975976",
            appId: "1:300390975976:web:bdaeafd4959f8c934e3c5d",
            measurementId: "G-Q5LRJJS758"
        };

        const firebaseConfig = typeof __firebase_config !== 'undefined'
            ? JSON.parse(__firebase_config)
            : fallbackFirebaseConfig;

        const appId = typeof __app_id !== 'undefined'
            ? __app_id
            : 'carrot-mai-vang-2026-jun-pham';

        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);
        setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn('Persistence warning:', err);
});
        const db = initializeFirestore(app, {
       experimentalForceLongPolling: true
   });
        const googleProvider = new GoogleAuthProvider();

        // =========================================================================
        // 2. BIẾN TRẠNG THÁI TOÀN CỤC & HÀM TIỆN ÍCH
        // =========================================================================
        let firebaseUser = null;
        let currentUser = null;
        let isCurrentUserAdmin = false;
        let userCarrotBalance = 0;
        let unsubUserWallet = null;
        let listenersInitialized = false;

        let totalCheckins = 0;
        let cheers = [];
        let donors = [];
        let donationAuditLogs = [];
        let voteProofs = [];
        let giftItems = [];
        let redemptions = [];
        let communityPosts = [];
        let activityLogs = [];
        let allWallets = [];
        let currentPostFilter = 'ALL';
        let selectedGiftForRedeem = null;

        let activeTargetInputId = null;
        let activeTargetBadgeId = null;

        let userWaterBalance = 0;
        let userGardenStage = 0;
        let userLastCheckinDate = '';
        let userLastShareDate = '';
        let userDailyShareCount = 0;
        let socialQuests = [];
        let selectedProofImages = [];
        let isGardenRaining = false;
        let selectedDonorImages = [];
        let selectedPostImages = [];
        let selectedGiftImages = [];
        let adminHistoryTab = 'DONATE';
        let userHistoryTab = 'GIFT_REDEEMED'; // 'GIFT_REDEEMED' | 'QUOTES'

        window.switchUserHistoryTab = function (tabKey) {
            userHistoryTab = tabKey;
            renderActivityHistoryModalContent();
        };

        const GARDEN_STAGES_CONFIG = [
            {
                img: 'carrot-stage-1.png',
                fallback: 'https://placehold.co/600x450/FFEDB9/476038?text=ANH+1%3A+NAM+DAT',
                badge: 'Ảnh 1/5 • Nắm đất trống',
                nextTitle: 'Bước 1: Gieo hạt (Cần 11 Giọt nước 💧)',
                nextDesc: 'Bấm nút Tưới nước để dùng 11 💧 gieo hạt giống xuống nắm đất.',
                btnLabel: '💧 Tưới Nước (-11 💧)',
                cost: 11,
                wateredSoFar: 0
            },
            {
                img: 'carrot-stage-2.png',
                fallback: 'https://placehold.co/600x450/FFEDB9/476038?text=ANH+2%3A+GIEO+HAT',
                badge: 'Ảnh 2/5 • Đã gieo hạt',
                nextTitle: 'Bước 2: Nảy mầm (Cần 11 💧)',
                nextDesc: 'Tưới thêm 11 💧 để hạt giống nảy mầm xanh tươi.',
                btnLabel: '💧 Tưới Nước (-11 💧)',
                cost: 11,
                wateredSoFar: 11
            },
            {
                img: 'carrot-stage-3.png',
                fallback: 'https://placehold.co/600x450/FFEDB9/476038?text=ANH+3%3A+NAY+MAM',
                badge: 'Ảnh 3/5 • Đã nảy mầm',
                nextTitle: 'Bước 3: Phát triển (Cần 11 💧)',
                nextDesc: 'Tưới thêm 11 💧 để cây cà rốt lớn mạnh và tạo củ.',
                btnLabel: '💧 Tưới Nước (-11 💧)',
                cost: 11,
                wateredSoFar: 22
            },
            {
                img: 'carrot-stage-4.png',
                fallback: 'https://placehold.co/600x450/FFEDB9/476038?text=ANH+4%3A+PHAT+TRIEN',
                badge: 'Ảnh 4/5 • Đang phát triển',
                nextTitle: 'Bước 4: Chín & Thu hoạch (Cần 12 💧)',
                nextDesc: 'Tưới 12 💧 cuối cùng để cà rốt chín và sẵn sàng thu hoạch!',
                btnLabel: '💧 Tưới Nước (-12 💧)',
                cost: 12,
                wateredSoFar: 33
            },
            {
                img: 'carrot-stage-5.png',
                fallback: 'https://placehold.co/600x450/FFA239/FFFFFF?text=ANH+5%3A+THU+HOACH+CARROT',
                badge: 'Ảnh 5/5 • Cà rốt chín (Sẵn sàng thu hoạch!)',
                nextTitle: '🎉 Cà rốt đã chín! Thu hoạch ngay để nhận +1 🥕',
                nextDesc: 'Bấm nút Thu hoạch bên cạnh để cất +1 🥕 vào ví và bắt đầu vụ mới.',
                btnLabel: '🥕 Thu Hoạch (+1 🥕)',
                cost: 0,
                wateredSoFar: 45
            }
        ];

        // Tải trước toàn bộ ảnh vườn cà rốt để chuyển giai đoạn không bị khựng
        [
            'carrot-stage-1.png',
            'carrot-stage-2.png',
            'carrot-stage-3.png',
            'carrot-stage-4.png',
            'carrot-stage-5.png',
            'carrot-stage-rain.png'
        ].forEach(src => {
            const preloadImg = new Image();
            preloadImg.src = src;
        });

        function getTodayStr() {
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }

        function formatDateTimeVN(ms) {
            if (!ms) return '';
            const d = new Date(ms);
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const mo = String(d.getMonth() + 1).padStart(2, '0');
            const yy = d.getFullYear();
            return `${hh}:${mm} • ${dd}/${mo}/${yy}`;
        }

        async function recordUserActivityLog(email, currencyType, amount, sourceLabel, detailText = '') {
            if (!email || !amount) return;
            try {
                await addDoc(publicCol('activity_logs'), {
                    userEmail: email.trim().toLowerCase(),
                    currencyType,
                    amount: Number(amount),
                    sourceLabel,
                    detailText,
                    createdAtMs: Date.now()
                });
            } catch (err) {
                console.warn('Activity log error:', err);
            }
        }

        async function applyWaterRewardAndLog(email, waterAmount, sourceLabel, detailText = '', extraWalletFields = {}) {
            const safeEmail = (email || '').trim().toLowerCase();
            const safeWater = Number(waterAmount || 0);
            if (!safeEmail || safeWater <= 0) return;

            const ref = walletDocRefByEmail(safeEmail);
            await setDoc(ref, {
                email: safeEmail,
                waterBalance: increment(safeWater),
                updatedAtMs: Date.now(),
                ...extraWalletFields
            }, { merge: true });

            await recordUserActivityLog(safeEmail, 'WATER', safeWater, sourceLabel, detailText);
        }

        async function applyCarrotRewardAndLog(email, carrotAmount, sourceLabel, detailText = '', displayName = '') {
            const safeEmail = (email || '').trim().toLowerCase();
            const safeCarrots = Number(carrotAmount || 0);
            if (!safeEmail || safeCarrots <= 0) return;

            const ref = walletDocRefByEmail(safeEmail);
            await setDoc(ref, {
                email: safeEmail,
                ...(displayName ? { name: displayName } : {}),
                carrotBalance: increment(safeCarrots),
                updatedAtMs: Date.now()
            }, { merge: true });

            await recordUserActivityLog(safeEmail, 'CARROT', safeCarrots, sourceLabel, detailText);
        }

        window.updateApprovedVoteProofWater = async function (proofId, newWaterValue) {
            if (!isTeamAdmin()) return;
            const item = voteProofs.find(p => p.id === proofId);
            if (!item) return;

            const oldWater = Number(item.waterEarned || item.rawPoints || (Number(item.points || 0) * 3) || 0);
            const nextWater = Math.max(0, parseInt(newWaterValue, 10) || 0);
            const deltaWater = nextWater - oldWater;

            try {
                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vote_proofs', proofId), {
                    waterEarned: nextWater,
                    editedBy: currentUser.email,
                    editedAtMs: Date.now()
                });

                if (item.userEmail && deltaWater !== 0) {
                    const safeEmail = item.userEmail.trim().toLowerCase();
                    await setDoc(walletDocRefByEmail(safeEmail), {
                        email: safeEmail,
                        waterBalance: increment(deltaWater),
                        updatedAtMs: Date.now()
                    }, { merge: true });

                    await recordUserActivityLog(
                        safeEmail,
                        'WATER',
                        deltaWater,
                        'Admin điều chỉnh Giọt nước (Vote)',
                        `Cập nhật từ ${oldWater} 💧 → ${nextWater} 💧`
                    );
                }

                showToast(
                    deltaWater === 0
                        ? `Đã lưu mức ${nextWater} 💧 (không có thay đổi số dư).`
                        : `Đã cập nhật phiếu thành ${nextWater} 💧 (${deltaWater > 0 ? `+${deltaWater}` : deltaWater} 💧 vào ví)!`,
                    'success'
                );
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi cập nhật lại số Giọt nước đã duyệt!', 'error');
            }
        };

        window.updateApprovedDonorCarrots = async function (donorId, newCarrotValue) {
            if (!isTeamAdmin()) return;
            const d = donors.find(item => item.id === donorId);
            if (!d) return;

            const audit = donationAuditLogs.find(a => a.donorDocId === donorId);
            const oldCarrots = audit
                ? Number(audit.approvedCarrots ?? Math.floor(Math.max(0, Number(audit.amount || 0)) / 50000) ?? 0)
                : 0;
            const nextCarrots = Math.max(0, parseInt(newCarrotValue, 10) || 0);
            const deltaCarrots = nextCarrots - oldCarrots;

            try {
                if (audit) {
                    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'donation_audit_logs', audit.id), {
                        approvedCarrots: nextCarrots,
                        editedBy: currentUser.email,
                        editedAtMs: Date.now()
                    });
                }

                if (audit && audit.email && deltaCarrots !== 0) {
                    const safeEmail = audit.email.trim().toLowerCase();
                    await setDoc(walletDocRefByEmail(safeEmail), {
                        email: safeEmail,
                        carrotBalance: increment(deltaCarrots),
                        updatedAtMs: Date.now()
                    }, { merge: true });

                    await recordUserActivityLog(
                        safeEmail,
                        'CARROT',
                        deltaCarrots,
                        'Admin điều chỉnh Carrot (Donate)',
                        `Cập nhật từ ${oldCarrots} 🥕 → ${nextCarrots} 🥕`
                    );
                }

                showToast(
                    deltaCarrots === 0
                        ? `Đã lưu mức ${nextCarrots} 🥕 (không có thay đổi số dư).`
                        : `Đã cập nhật thành ${nextCarrots} 🥕 (${deltaCarrots > 0 ? `+${deltaCarrots}` : deltaCarrots} 🥕 vào ví)!`,
                    'success'
                );
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi cập nhật lại số Carrot đã duyệt!', 'error');
            }
        };

        let lastRenderedGardenStage = null;
        function renderGardenUI() {
            if (isGardenRaining) return;
            const stageIdx = Math.min(Math.max(Number(userGardenStage) || 0, 0), 4);
            const cfg = GARDEN_STAGES_CONFIG[stageIdx];

                     const layers = document.querySelectorAll('.garden-layer');
         const nextStageKey = String(stageIdx);
         const prevStageKey = lastRenderedGardenStage !== null ? String(lastRenderedGardenStage) : null;

         layers.forEach(layer => {
         const key = layer.dataset.stage;
         layer.classList.remove('garden-rain-anim', 'z-20', 'z-10', 'z-0');

         if (key === nextStageKey) {
            layer.classList.add('z-20', 'opacity-100');
            layer.classList.remove('opacity-0');
                } else if (key === prevStageKey) {
                    layer.classList.add('z-10', 'opacity-100');
                    layer.classList.remove('opacity-0');
                } else {
                    layer.classList.add('z-0', 'opacity-0');
                    layer.classList.remove('opacity-100');
                }
            });

         lastRenderedGardenStage = nextStageKey;

            const badgeEl = document.getElementById('garden-stage-badge');
            if (badgeEl) badgeEl.textContent = cfg.badge;

            const pillEl = document.getElementById('garden-water-progress-pill');
            if (pillEl) pillEl.textContent = `Đã tưới: ${cfg.wateredSoFar} / 48 💧`;

            const titleEl = document.getElementById('garden-next-step-title');
            if (titleEl) titleEl.textContent = cfg.nextTitle;

            const descEl = document.getElementById('garden-next-step-desc');
            if (descEl) descEl.textContent = cfg.nextDesc;

            const btnEl = document.getElementById('garden-action-btn');
            if (btnEl) btnEl.textContent = cfg.btnLabel;

            const fastBtnEl = document.getElementById('garden-fast-forward-btn');
            if (fastBtnEl) {
                fastBtnEl.classList.toggle('hidden', stageIdx >= 4);
                fastBtnEl.disabled = userWaterBalance < 48;
                fastBtnEl.classList.toggle('opacity-55', userWaterBalance < 48);
                fastBtnEl.title = userWaterBalance < 48
                    ? `Cần tối thiểu 48 💧 để tưới nhanh 48 giọt (Hiện có ${userWaterBalance} 💧)`
                    : 'Dùng 48 Giọt nước 💧 tưới thẳng tới giai đoạn chín thu hoạch';
            }

            for (let i = 1; i <= 4; i++) {
                const card = document.getElementById(`stage-card-${i}`);
                const status = document.getElementById(`stage-status-${i}`);
                if (!card || !status) continue;
                if (stageIdx >= i) {
                    card.className = 'p-3 rounded-2xl bg-[#FFEDB9] border-2 border-[#FFA239] text-center space-y-1';
                    status.textContent = '✅ Hoàn thành';
                    status.className = 'text-[10px] font-extrabold text-[#476038]';
                } else if (stageIdx === i - 1) {
                    card.className = 'p-3 rounded-2xl bg-white border-2 border-[#476038] text-center space-y-1 shadow-sm';
                    status.textContent = '⏳ Đang chờ tưới';
                    status.className = 'text-[10px] font-extrabold text-[#FFA239]';
                } else {
                    card.className = 'p-3 rounded-2xl bg-white/70 border border-[#FFA239]/35 text-center space-y-1 opacity-75';
                    status.textContent = '🔒 Chưa mở';
                    status.className = 'text-[10px] font-semibold text-[#6F4E37]';
                }
            }
        }

        function renderDailyQuestsUI() {
            const today = getTodayStr();
            const dateBadge = document.getElementById('daily-quest-date-badge');
            if (dateBadge) {
                const parts = today.split('-');
                dateBadge.textContent = `Ngày ${parts[2]}/${parts[1]}/${parts[0]}`;
            }

            const checkedInToday = userLastCheckinDate === today;
            const checkinProgress = document.getElementById('quest-checkin-progress');
            const checkinBtn = document.getElementById('quest-checkin-btn');
            if (checkinProgress) checkinProgress.textContent = checkedInToday ? '1 / 1 giọt hôm nay ✅' : '0 / 1 giọt hôm nay';
            if (checkinBtn) {
                checkinBtn.textContent = checkedInToday ? '✅ Đã Điểm Danh Hôm Nay' : '💧 Điểm Danh Nhận +1 Giọt';
                checkinBtn.disabled = checkedInToday;
                checkinBtn.classList.toggle('opacity-60', checkedInToday);
            }

const sharesToday = userLastShareDate === today ? (Number(userDailyShareCount) || 0) : 0;
const shareProgress = document.getElementById('quest-share-progress');
const shareBtn = document.getElementById('quest-share-btn');
if (shareProgress) shareProgress.textContent = `${Math.min(sharesToday, 5)} / 5 giọt hôm nay${sharesToday >= 5 ? ' ✅' : ''}`;
if (shareBtn) {
    shareBtn.textContent = sharesToday >= 5 ? '✅ Đã Đạt 5 Giọt' : '🔗 Gửi link bài đăng';
}
        }

        function updateWaterAndGardenDisplay() {
            const safeWater = Math.max(0, Number(userWaterBalance || 0));
            ['header-water-balance', 'harvest-water-balance'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = safeWater.toLocaleString('vi-VN');
            });
            renderGardenUI();
            renderDailyQuestsUI();
        }

        window.handleGardenAction = async function () {
            if (!isGoogleAccountLoggedIn()) {
                openAuthModal();
                showToast('Vui lòng đăng nhập tài khoản Google hoặc Email để tưới vườn cà rốt!', 'info');
                return;
            }
            const stageIdx = Math.min(Math.max(Number(userGardenStage) || 0, 0), 4);
            const cfg = GARDEN_STAGES_CONFIG[stageIdx];
            const ref = walletDocRefByEmail(currentUser.email);

            try {
                if (stageIdx < 4) {
                    if (userWaterBalance < cfg.cost) {
                        showToast(`Bạn cần ${cfg.cost} Giọt nước 💧 để thực hiện bước này (Hiện có: ${userWaterBalance} 💧). Hãy vote hoặc làm nhiệm vụ để tích thêm nước nhé!`, 'error');
                        return;
                    }
                    const nextStage = stageIdx + 1;
                    await setDoc(ref, {
                        email: currentUser.email.trim().toLowerCase(),
                        name: currentUser.name || currentUser.email.split('@')[0],
                        waterBalance: increment(-cfg.cost),
                        gardenStage: nextStage,
                        updatedAtMs: Date.now()
                    }, { merge: true });

                    const stageLabels = ['', 'Gieo hạt', 'Nảy mầm', 'Phát triển', 'Cà rốt chín'];
                    showToast(`Đã tưới -${cfg.cost} 💧! Vườn chuyển sang giai đoạn: ${stageLabels[nextStage]}.`, 'success');
                } else {
                    await applyCarrotRewardAndLog(
                        currentUser.email,
                        1,
                        'Thu hoạch Cà rốt từ vườn',
                        'Hoàn thành đủ 48 Giọt nước tưới 4 giai đoạn',
                        currentUser.name || currentUser.email.split('@')[0]
                    );
                    await setDoc(ref, {
                        gardenStage: 0,
                        updatedAtMs: Date.now()
                    }, { merge: true });
                    showToast('🎉 Thu hoạch thành công +1 🥕 vào Ví Carrot! Nắm đất đã sẵn sàng cho vụ mới.', 'success');
                }
            } catch (err) {
                console.error(err);
                showToast('Không thể cập nhật vườn cà rốt lúc này. Vui lòng thử lại!', 'error');
            }
        };

        window.handleGardenFastForward50 = async function () {
            if (!isGoogleAccountLoggedIn()) {
                openAuthModal();
                showToast('Vui lòng đăng nhập tài khoản Google hoặc Email để tưới vườn cà rốt!', 'info');
                return;
            }
            const stageIdx = Math.min(Math.max(Number(userGardenStage) || 0, 0), 4);
            if (stageIdx >= 4) {
                showToast('Cà rốt đã chín rồi! Hãy bấm nút Thu Hoạch để nhận +1 🥕 nhé.', 'info');
                return;
            }

            // Tính chính xác số giọt nước CÒN THIẾU dựa trên giai đoạn hiện tại
            // 4 bước tương ứng: [11, 11, 11, 15] = Tổng 48 giọt
            const stageCosts = [11, 11, 11, 15];
            const remainingWaterNeeded = stageCosts.slice(stageIdx).reduce((sum, cost) => sum + cost, 0);

            if (userWaterBalance < remainingWaterNeeded) {
                showToast(`Bạn cần đủ ${remainingWaterNeeded} Giọt nước 💧 để tưới nhanh phần còn lại (Hiện có: ${userWaterBalance} 💧)!`, 'error');
                return;
            }

            const walletRef = walletDocRefByEmail(currentUser.email);
            const imgEl = document.getElementById('garden-stage-image');
            const badgeEl = document.getElementById('garden-stage-badge');
            const btnEl = document.getElementById('garden-action-btn');
            const fastBtnEl = document.getElementById('garden-fast-forward-btn');

            try {
                isGardenRaining = true;
                if (btnEl) btnEl.disabled = true;
                if (fastBtnEl) fastBtnEl.disabled = true;

                document.querySelectorAll('.garden-layer').forEach(layer => {
                    const isRain = layer.dataset.stage === 'rain';
                    layer.classList.remove('z-20', 'z-10', 'z-0');
                    if (isRain) {
                        layer.classList.add('z-20', 'opacity-100', 'garden-rain-anim');
                        layer.classList.remove('opacity-0');
                    } else if (layer.dataset.stage === String(stageIdx)) {
                        layer.classList.add('z-10', 'opacity-100');
                        layer.classList.remove('opacity-0');
                    } else {
                        layer.classList.add('z-0', 'opacity-0');
                        layer.classList.remove('opacity-100');
                    }
                });
                lastRenderedGardenStage = 'rain';
                
                if (badgeEl) {
                    badgeEl.textContent = `🌧️ Cơn mưa tưới mát ${remainingWaterNeeded} 💧...`;
                }

                await Promise.all([
                    setDoc(walletRef, {
                        email: currentUser.email.trim().toLowerCase(),
                        name: currentUser.name || currentUser.email.split('@')[0],
                        waterBalance: increment(-remainingWaterNeeded),
                        gardenStage: 4,
                        updatedAtMs: Date.now()
                    }, { merge: true }),
                    new Promise(resolve => setTimeout(resolve, 1800))
                ]);
                userGardenStage = 4;
                isGardenRaining = false;
                if (btnEl) btnEl.disabled = false;
                renderGardenUI();

                showToast(`⚡ Đã tưới thêm ${remainingWaterNeeded} 💧 còn lại! Cà rốt đã chín (Ảnh 5/5), bấm Thu Hoạch để nhận +1 🥕 ngay nhé!`, 'success');
            } catch (err) {
                console.error(err);
                isGardenRaining = false;
                if (btnEl) btnEl.disabled = false;
                renderGardenUI();
                showToast(`Không thể tưới nhanh ${remainingWaterNeeded} giọt lúc này. Vui lòng thử lại!`, 'error');
            }
        };
        
        window.openSocialQuestGuideModal = function () {
    document.getElementById('social-quest-guide-modal')?.classList.remove('hidden');
};

window.closeSocialQuestGuideModal = function () {
    document.getElementById('social-quest-guide-modal')?.classList.add('hidden');
};

window.openSocialQuestModal = function () {
    if (!isGoogleAccountLoggedIn()) {
        openAuthModal();
        showToast('Vui lòng đăng nhập tài khoản để gửi link bài đăng!', 'info');
        return;
    }
    const today = getTodayStr();
    const sharesToday = userLastShareDate === today ? (Number(userDailyShareCount) || 0) : 0;
    if (sharesToday >= 5) {
        showToast('Bạn đã đạt tối đa 5 Giọt nước từ nhiệm vụ đăng bài hôm nay rồi! Quay lại vào ngày mai nhé.', 'info');
        return;
    }
    document.getElementById('social-quest-modal')?.classList.remove('hidden');
};

window.closeSocialQuestModal = function () {
    document.getElementById('social-quest-modal')?.classList.add('hidden');
};

window.submitSocialQuestProof = async function (e) {
    e.preventDefault();
    if (!isGoogleAccountLoggedIn()) {
        openAuthModal();
        return;
    }

    const entries = [
        { platform: 'Threads', link: document.getElementById('social-link-threads')?.value.trim() || '', water: 1 },
        { platform: 'Facebook', link: document.getElementById('social-link-facebook')?.value.trim() || '', water: 1 },
        { platform: 'Instagram', link: document.getElementById('social-link-instagram')?.value.trim() || '', water: 1 },
        { platform: 'TikTok', link: document.getElementById('social-link-tiktok')?.value.trim() || '', water: 2 }
    ].filter(item => item.link !== '');

    if (entries.length === 0) {
        showToast('Vui lòng dán ít nhất 1 đường link bài đăng!', 'error');
        return;
    }

    const today = getTodayStr();
    const myEmail = currentUser.email.trim().toLowerCase();
    const toSubmit = [];
    const skippedPlatforms = [];

    entries.forEach(item => {
        const duplicate = socialQuests.some(q =>
            q.email === myEmail &&
            q.questDate === today &&
            (q.platform || 'Threads') === item.platform
        );
        if (duplicate) {
            skippedPlatforms.push(item.platform);
        } else {
            toSubmit.push(item);
        }
    });

    if (toSubmit.length === 0) {
        showToast(`Hôm nay bạn đã gửi bài trên ${skippedPlatforms.join(', ')} rồi!`, 'info');
        return;
    }

    try {
        for (const item of toSubmit) {
            await addDoc(publicCol('social_quests'), {
                email: myEmail,
                displayName: currentUser.name || currentUser.email.split('@')[0],
                platform: item.platform,
                linkOrNote: item.link,
                proofImage: '',
                expectedWater: item.water,
                questDate: today,
                status: 'PENDING',
                createdAtMs: Date.now()
            });
        }
        e.target.reset();
        closeSocialQuestModal();

        const totalExpected = toSubmit.reduce((sum, i) => sum + i.water, 0);
        const sentNames = toSubmit.map(i => i.platform).join(', ');
        showToast(
            `Đã gửi ${toSubmit.length} link (${sentNames})! Khi duyệt sẽ nhận +${totalExpected} 💧.` +
            (skippedPlatforms.length ? ` (Bỏ qua trùng hôm nay: ${skippedPlatforms.join(', ')})` : ''),
            'success'
        );
    } catch (err) {
        console.error(err);
        showToast('Lỗi khi gửi link bài đăng. Vui lòng thử lại!', 'error');
    }
};

window.approveSocialQuest = async function (questId, customWaterAmount = null) {
    if (!isTeamAdmin()) return;
    const q = socialQuests.find(item => item.id === questId);
    if (!q || q.status === 'APPROVED') return;

    const defaultWater = Number(q.expectedWater || (q.platform === 'TikTok' ? 2 : 1));
    const waterToAdd = customWaterAmount !== null ? Math.max(0, Number(customWaterAmount)) : defaultWater;
    try {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'social_quests', questId), {
            status: 'APPROVED',
            approvedWater: waterToAdd,
            approvedBy: currentUser.email,
            approvedAtMs: Date.now()
        });
        if (q.email && waterToAdd > 0) {
            await applyWaterRewardAndLog(
                q.email,
                waterToAdd,
                `Đăng bài ${q.platform || 'MXH'} khều vote / donate`,
                q.linkOrNote || 'Bài đăng hợp lệ',
                {
                    name: q.displayName || q.email.split('@')[0],
                    lastShareDate: q.questDate || getTodayStr(),
                    dailyShareCount: increment(waterToAdd)
                }
            );
        }
        showToast(`Đã duyệt bài ${q.platform || ''} & cộng +${waterToAdd} 💧 cho ${q.displayName}!`, 'success');
    } catch (err) {
        console.error(err);
        showToast('Lỗi khi duyệt nhiệm vụ đăng bài!', 'error');
    }
};

        window.deleteSocialQuest = async function (questId) {
            if (!isTeamAdmin()) return;
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'social_quests', questId));
            showToast('Đã xóa minh chứng đăng bài.', 'info');
        };

        function renderSocialQuests() {
            const pendingSec = document.getElementById('pending-social-quests-section');
            const pendingList = document.getElementById('pending-social-quests-list');
            if (!pendingSec || !pendingList) return;

            const pending = socialQuests.filter(q => q.status !== 'APPROVED' && q.status !== 'REJECTED');
            if (isTeamAdmin() && pending.length > 0) {
                pendingSec.classList.remove('hidden');
                pendingList.innerHTML = pending.map(q => `
                    <div onclick="openAdminReviewModal('QUEST', '${q.id}')" class="p-3 rounded-xl bg-white hover:bg-[#FFEDB9]/60 border border-[#FFA239]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div class="flex items-start gap-2.5 min-w-0 flex-1">
                            <input type="checkbox" data-batch-type="QUEST" value="${q.id}" onclick="event.stopPropagation()" class="mt-1 accent-[#476038] cursor-pointer shrink-0">
                            <div class="min-w-0">
                                <p class="font-bold text-[#476038]">📢 ${escapeHTML(q.displayName)} <span class="px-2 py-0.5 rounded-full bg-[#38BDF8] text-white text-[10px] font-extrabold ml-1">${escapeHTML(q.platform || 'MXH')} +${q.expectedWater || (q.platform === 'TikTok' ? 2 : 1)} 💧</span></p>
                                <p class="text-[11px] text-[#6F4E37] truncate max-w-[240px] sm:max-w-md">${escapeHTML(q.linkOrNote || '')}</p>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center justify-end gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button onclick="approveSocialQuest('${q.id}')" class="px-2.5 py-1 rounded-lg bg-[#808000] text-white font-bold cursor-pointer">Duyệt</button>
                            <button onclick="deleteSocialQuest('${q.id}')" class="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer">Xóa</button>
                            <button onclick="rejectSubmission('social_quests', '${q.id}', 'bài đăng truyền thông')" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold cursor-pointer">Từ chối</button>
                        </div>
                    </div>
                `).join('');
            } else {
                pendingSec.classList.add('hidden');
            }
        }

     window.addDonorAmount = function (delta) {
         const input = document.getElementById('donor-amount');
         if (!input) return;
         const current = Math.max(0, Number(input.value || 0));
         input.value = current + Number(delta || 0);
         window.updateDonorCarrotPreview();
     };

     window.setDonorAmount = function (val) {
         const input = document.getElementById('donor-amount');
         if (!input) return;
         input.value = val > 0 ? val : '';
         window.updateDonorCarrotPreview();
     };

     window.updateDonorCarrotPreview = function () {
         const amount = Number(document.getElementById('donor-amount')?.value || 0);
         const preview = document.getElementById('donor-carrot-preview');
         if (!preview) return;
         const carrots = Math.floor(amount / 50000);
         if (amount <= 0) {
             preview.textContent = 'Quy đổi: 50.000đ = 1 🥕 (Nhập tối thiểu 50.000đ để nhận Carrot)';
             return;
         }
         const formatted = amount.toLocaleString('vi-VN');
         preview.textContent = carrots > 0
             ? `Bạn đang nhập: ${formatted}đ → Quy đổi: +${carrots} 🥕 (nếu có nhập Email tài khoản)`
             : `Bạn đang nhập: ${formatted}đ (Chưa đủ 50.000đ để quy đổi Carrot)`;
     };

        function compressProofImageFile(file) {
            return new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const maxDim = 900;
                        let w = img.width;
                        let h = img.height;
                        if (w > maxDim || h > maxDim) {
                            if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                            else { w = Math.round((w * maxDim) / h); h = maxDim; }
                        }
                        canvas.width = w;
                        canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        resolve(canvas.toDataURL('image/jpeg', 0.72));
                    };
                    img.onerror = () => resolve(ev.target.result);
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            });
        }

        // Quản lý danh sách không giới hạn ảnh minh chứng VOTE
        window.renderProofMultiImagesPreview = function () {
            const container = document.getElementById('proof-multi-images-preview');
            const badge = document.getElementById('proof-drive-badge');
            if (!container) return;

            if (selectedProofImages.length === 0) {
                container.classList.add('hidden');
                container.innerHTML = '';
                if (badge) badge.classList.add('hidden');
                return;
            }

            container.classList.remove('hidden');
            container.innerHTML = selectedProofImages.map((src, idx) => `
                <div class="relative aspect-square rounded-xl overflow-hidden border border-[#FFA239] bg-white group">
                    <img src="${src}" class="w-full h-full object-cover" alt="Ảnh ${idx + 1}">
                    <button type="button" onclick="removeProofImageAt(${idx})" title="Xóa ảnh này"
                            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#476038]/90 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer">
                        ✕
                    </button>
                    <span class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">#${idx + 1}</span>
                </div>
            `).join('');

            if (badge) {
                badge.textContent = `✅ Đã đính kèm ${selectedProofImages.length} ảnh minh chứng vote`;
                badge.classList.remove('hidden');
            }
        };

        window.removeProofImageAt = function (index) {
            selectedProofImages.splice(index, 1);
            renderProofMultiImagesPreview();
        };

        window.openUnlimitedProofImagesPicker = function () {
            const picker = document.getElementById('multi-proof-file-picker');
            if (!picker) return;
            picker.value = '';
            picker.onchange = async (e) => {
                const files = Array.from(e.target.files || []);
                if (!files.length) return;
                showToast(`Đang xử lý ${files.length} ảnh minh chứng...`, 'info');
                for (const f of files) {
                    if (f.type.startsWith('image/')) {
                        const dataUrl = await compressProofImageFile(f);
                        selectedProofImages.push(dataUrl);
                    }
                }
                renderProofMultiImagesPreview();
                showToast(`Đã thêm ${files.length} ảnh (Tổng cộng: ${selectedProofImages.length} ảnh)!`, 'success');
            };
            picker.click();
        };

        // Quản lý danh sách không giới hạn ảnh minh chứng DONATE
        window.renderDonorMultiImagesPreview = function () {
            const container = document.getElementById('donor-multi-images-preview');
            const badge = document.getElementById('donor-drive-badge');
            if (!container) return;

            if (selectedDonorImages.length === 0) {
                container.classList.add('hidden');
                container.innerHTML = '';
                if (badge) badge.classList.add('hidden');
                return;
            }

            container.classList.remove('hidden');
            container.innerHTML = selectedDonorImages.map((src, idx) => `
                <div class="relative aspect-square rounded-xl overflow-hidden border border-[#FFA239] bg-white group">
                    <img src="${src}" class="w-full h-full object-cover" alt="Sao kê ${idx + 1}">
                    <button type="button" onclick="removeDonorImageAt(${idx})" title="Xóa ảnh này"
                            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#476038]/90 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer">
                        ✕
                    </button>
                    <span class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">#${idx + 1}</span>
                </div>
            `).join('');

            if (badge) {
                badge.textContent = `✅ Đã đính kèm ${selectedDonorImages.length} ảnh minh chứng chuyển khoản`;
                badge.classList.remove('hidden');
            }
        };

        window.removeDonorImageAt = function (index) {
            selectedDonorImages.splice(index, 1);
            renderDonorMultiImagesPreview();
        };
        window.renderGiftMultiImagesPreview = function () {
            const container = document.getElementById('gift-multi-images-preview');
            const badge = document.getElementById('new-gift-drive-badge');
            if (!container) return;

            if (selectedGiftImages.length === 0) {
                container.classList.add('hidden');
                container.innerHTML = '';
                if (badge) badge.classList.add('hidden');
                return;
            }

            container.classList.remove('hidden');
            container.innerHTML = selectedGiftImages.map((src, idx) => `
                <div class="relative aspect-square rounded-xl overflow-hidden border border-[#FFA239] bg-white group">
                    <img src="${src}" class="w-full h-full object-cover" alt="Ảnh quà ${idx + 1}">
                    <button type="button" onclick="removeGiftImageAt(${idx})" title="Xóa ảnh này"
                            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#476038]/90 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer">
                        ✕
                    </button>
                    <span class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">#${idx + 1}</span>
                </div>
            `).join('');

            if (badge) {
                badge.textContent = `✅ Đã đính kèm ${selectedGiftImages.length} ảnh quà tặng`;
                badge.classList.remove('hidden');
            }
        };

        window.removeGiftImageAt = function (index) {
            selectedGiftImages.splice(index, 1);
            renderGiftMultiImagesPreview();
        };

        window.openUnlimitedGiftImagesPicker = function () {
            const picker = document.getElementById('multi-gift-file-picker');
            if (!picker) return;
            picker.value = '';
            picker.onchange = async (e) => {
                const files = Array.from(e.target.files || []);
                if (!files.length) return;
                showToast(`Đang xử lý ${files.length} ảnh quà tặng...`, 'info');
                for (const f of files) {
                    if (f.type.startsWith('image/')) {
                        const dataUrl = await compressProofImageFile(f);
                        selectedGiftImages.push(dataUrl);
                    }
                }
                renderGiftMultiImagesPreview();
                showToast(`Đã thêm ${files.length} ảnh (Tổng cộng: ${selectedGiftImages.length} ảnh)!`, 'success');
            };
            picker.click();
        };
                window.renderPostMultiImagesPreview = function () {
            const container = document.getElementById('post-multi-images-preview');
            const badge = document.getElementById('post-image-badge');
            if (!container) return;

            if (selectedPostImages.length === 0) {
                container.classList.add('hidden');
                container.innerHTML = '';
                if (badge) badge.classList.add('hidden');
                return;
            }

            container.classList.remove('hidden');
            container.innerHTML = selectedPostImages.map((src, idx) => `
                <div class="relative aspect-square rounded-xl overflow-hidden border border-[#FFA239] bg-white group">
                    <img src="${src}" class="w-full h-full object-cover" alt="Ảnh bài đăng ${idx + 1}">
                    <button type="button" onclick="removePostImageAt(${idx})" title="Xóa ảnh này"
                            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#476038]/90 text-white text-[10px] font-bold flex items-center justify-center cursor-pointer">
                        ✕
                    </button>
                    <span class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">#${idx + 1}</span>
                </div>
            `).join('');

            if (badge) {
                badge.textContent = `✅ Đã đính kèm ${selectedPostImages.length} ảnh bài đăng`;
                badge.classList.remove('hidden');
            }
        };

        window.removePostImageAt = function (index) {
            selectedPostImages.splice(index, 1);
            renderPostMultiImagesPreview();
        };

        window.openUnlimitedPostImagesPicker = function () {
            const picker = document.getElementById('multi-post-file-picker');
            if (!picker) return;
            picker.value = '';
            picker.onchange = async (e) => {
                const files = Array.from(e.target.files || []);
                if (!files.length) return;
                showToast(`Đang xử lý ${files.length} ảnh bài đăng...`, 'info');
                for (const f of files) {
                    if (f.type.startsWith('image/')) {
                        const dataUrl = await compressProofImageFile(f);
                        selectedPostImages.push(dataUrl);
                    }
                }
                renderPostMultiImagesPreview();
                showToast(`Đã thêm ${files.length} ảnh (Tổng cộng: ${selectedPostImages.length} ảnh)!`, 'success');
            };
            picker.click();
        };
        window.openUnlimitedDonorImagesPicker = function () {
            const picker = document.getElementById('multi-donor-file-picker');
            if (!picker) return;
            picker.value = '';
            picker.onchange = async (e) => {
                const files = Array.from(e.target.files || []);
                if (!files.length) return;
                showToast(`Đang xử lý ${files.length} ảnh minh chứng chuyển khoản...`, 'info');
                for (const f of files) {
                    if (f.type.startsWith('image/')) {
                        const dataUrl = await compressProofImageFile(f);
                        selectedDonorImages.push(dataUrl);
                    }
                }
                renderDonorMultiImagesPreview();
                showToast(`Đã thêm ${files.length} ảnh (Tổng cộng: ${selectedDonorImages.length} ảnh)!`, 'success');
            };
            picker.click();
        };

        function isGoogleAccountLoggedIn() {
            return Boolean(
                firebaseUser &&
                !firebaseUser.isAnonymous &&
                currentUser &&
                currentUser.email
            );
        }

        function isTeamAdmin() {
            return Boolean(isGoogleAccountLoggedIn() && isCurrentUserAdmin);
        }

        async function verifyAdminRoleByUid(uid) {
            if (!uid) return false;
            try {
                const adminSnap = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'admins', uid));
                return adminSnap.exists() && adminSnap.data()?.role === 'admin';
            } catch (err) {
                console.warn('Admin check notice:', err?.message || err);
                return false;
            }
        }

        function publicCol(colName) {
            return collection(db, 'artifacts', appId, 'public', 'data', colName);
        }

        function emailToWalletKey(email) {
            return email.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_');
        }

        function walletDocRefByEmail(email) {
            return doc(db, 'artifacts', appId, 'public', 'data', 'wallets', emailToWalletKey(email));
        }

        async function adjustUserWalletBalanceByEmail(email, delta, displayName = '') {
            if (!email) return;
            const ref = walletDocRefByEmail(email);
            await setDoc(ref, {
                email: email.trim().toLowerCase(),
                name: displayName || email.split('@')[0],
                carrotBalance: increment(delta),
                updatedAtMs: Date.now()
            }, { merge: true });
        }

        function escapeHTML(str) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function formatImageOrLink(raw) {
            if (!raw) return '';
            const trimmed = raw.trim();
            if (trimmed.startsWith('data:image/')) return trimmed;
            const driveMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
            if (driveMatch && driveMatch[1]) {
                return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
            }
            return trimmed;
        }

        function buildProofImageViewerHTML(rawProof, altText = 'Ảnh minh chứng') {
            if (!rawProof || !rawProof.trim()) {
                return `<p class="text-xs text-[#808080]">Không tìm thấy tệp ảnh đính kèm.</p>`;
            }
            const trimmed = rawProof.trim();
            const isDataUrl = trimmed.startsWith('data:image/');
            const formattedSrc = formatImageOrLink(trimmed);
            const driveIdMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
            const fallbackSrc = driveIdMatch && driveIdMatch[1]
                ? `https://drive.google.com/thumbnail?id=${driveIdMatch[1]}&sz=w1000`
                : formattedSrc;

            return `
                <div class="space-y-2">
                    <div class="rounded-2xl overflow-hidden border border-[#808080]/40 bg-white p-2">
                        <img src="${escapeHTML(formattedSrc)}"
                             onerror="if(this.src !== '${escapeHTML(fallbackSrc)}') { this.src = '${escapeHTML(fallbackSrc)}'; } else { this.style.display='none'; }"
                             alt="${escapeHTML(altText)}"
                             class="w-full max-h-[340px] object-contain mx-auto rounded-xl">
                    </div>
                    ${!isDataUrl ? `
                        <a href="${escapeHTML(trimmed)}" target="_blank" rel="noopener noreferrer"
                           class="inline-flex items-center justify-center w-full py-2 rounded-xl bg-[#FFEDB9] border border-[#FFA239] text-xs font-bold text-[#476038] hover:bg-[#FFA259]/30 transition">
                            Mở liên kết ảnh gốc trong tab mới ↗
                        </a>
                    ` : ''}
                </div>
            `;
        }

        window.copyTextWithToast = function (text, successMsg) {
            const temp = document.createElement('textarea');
            temp.value = text;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            showToast(successMsg || 'Đã sao chép!', 'success');
        };

        window.showToast = function (message, type = 'info') {
            const container = document.getElementById('toast-container');
            if (!container) return;
            const colors = {
                success: 'bg-[#476038] text-white border-[#FFA239]',
                error: 'bg-red-600 text-white border-red-300',
                info: 'bg-[#FFFDF7] text-[#476038] border-[#FFA239]'
            };
            const el = document.createElement('div');
            el.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs font-bold leading-relaxed transition transform translate-y-0 ${colors[type] || colors.info}`;
            el.textContent = message;
            container.appendChild(el);
            setTimeout(() => {
                el.style.opacity = '0';
                setTimeout(() => el.remove(), 300);
            }, 3800);
        };

        // Chèn tệp ảnh trực tiếp (nén nhẹ để lưu mượt lên Firestore)
        window.openFileAttachmentPicker = function (inputId, badgeId) {
            activeTargetInputId = inputId;
            activeTargetBadgeId = badgeId;
            const picker = document.getElementById('direct-file-picker');
            if (picker) {
                picker.value = '';
                picker.click();
            }
        };

        document.getElementById('direct-file-picker')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file || !activeTargetInputId) return;

            const reader = new FileReader();
            reader.onload = function (ev) {
                const img = new Image();
                img.onload = function () {
                    const canvas = document.createElement('canvas');
                    const maxDim = 900;
                    let w = img.width;
                    let h = img.height;
                    if (w > maxDim || h > maxDim) {
                        if (w > h) {
                            h = Math.round((h * maxDim) / w);
                            w = maxDim;
                        } else {
                            w = Math.round((w * maxDim) / h);
                            h = maxDim;
                        }
                    }
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.78);

                    const inputEl = document.getElementById(activeTargetInputId);
                    const badgeEl = activeTargetBadgeId ? document.getElementById(activeTargetBadgeId) : null;
                    if (inputEl) inputEl.value = compressedDataUrl;
                    if (badgeEl) {
                        badgeEl.textContent = `✅ Đã đính kèm ảnh: ${file.name}`;
                        badgeEl.classList.remove('hidden');
                    }
                    showToast('Đã đính kèm ảnh thành công!', 'success');
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        });

        // =========================================================================
        // 3. ĐIỀU HƯỚNG TAB & XÁC THỰC GOOGLE / EMAIL
        // =========================================================================
        window.switchSection = function (sectionKey) {
            document.querySelectorAll('.app-section').forEach(sec => sec.classList.add('hidden'));
            const target = document.getElementById(`section-${sectionKey}`);
            if (target) target.classList.remove('hidden');

            document.querySelectorAll('.nav-pill').forEach(btn => {
                btn.classList.toggle('tab-active', btn.dataset.nav === sectionKey);
            });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        window.copyVoteLink = function () {
            const url = 'https://giaimaivang.com.vn/jun-pham-245261202165128489.htm';
            const temp = document.createElement('textarea');
            temp.value = url;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            showToast('Đã sao chép link bầu chọn Mai Vàng! Gửi ngay cho bạn bè nhé!', 'success');
        };

        window.openAuthModal = function () {
            document.getElementById('auth-modal')?.classList.remove('hidden');
        };

        window.closeAuthModal = function () {
            document.getElementById('auth-modal')?.classList.add('hidden');
        };

        window._emailAuthMode = 'login';
        window.handleEmailPasswordAuth = async function (e) {
            e.preventDefault();
            const email = document.getElementById('auth-email-input')?.value.trim();
            const pass = document.getElementById('auth-password-input')?.value;
            const displayName = document.getElementById('auth-display-name')?.value.trim();
            if (!email || !pass) return;

            try {
                if (window._emailAuthMode === 'register') {
                    const cred = await createUserWithEmailAndPassword(auth, email, pass);
                    if (displayName) {
                        await updateProfile(cred.user, { displayName });
                    }
                    closeAuthModal();
                    showToast('Đăng ký tài khoản thành công! Ví Carrot của bạn đã sẵn sàng.', 'success');
                } else {
                    await signInWithEmailAndPassword(auth, email, pass);
                    closeAuthModal();
                    showToast('Đăng nhập thành công!', 'success');
                }
            } catch (err) {
                console.error(err);
                const msg = err.code === 'auth/email-already-in-use'
                    ? 'Email này đã đăng ký rồi! Hãy bấm nút Đăng Nhập.'
                    : err.code === 'auth/invalid-credential'
                    ? 'Sai Email hoặc Mật khẩu, vui lòng kiểm tra lại!'
                    : 'Không thể xác thực Email lúc này. Hãy bật Email/Password trên Firebase!';
                showToast(msg, 'error');
            }
        };

        window.handleCreateOrResetPassword = async function () {
            const email = document.getElementById('auth-email-input')?.value.trim();
            if (!email) {
                showToast('Hãy nhập địa chỉ Email của bạn vào ô Email phía trên trước nhé!', 'info');
                return;
            }
            try {
                await sendPasswordResetEmail(auth, email);
                showToast('Đã gửi link tạo/đặt lại mật khẩu về hộp thư Gmail của bạn! (Kiểm tra cả mục Thư rác/Spam)', 'success');
            } catch (err) {
                console.error(err);
                showToast('Không thể gửi email đặt mật khẩu. Hãy kiểm tra lại địa chỉ Email!', 'error');
            }
        };

        window.signInWithGooglePopup = async function () {
            try {
                await signInWithPopup(auth, googleProvider);
                closeAuthModal();
                showToast('Đăng nhập tài khoản Google thành công!', 'success');
            } catch (err) {
                console.error(err);
                showToast('Không thể đăng nhập Google lúc này. Kiểm tra lại miền được ủy quyền trên Firebase!', 'error');
            }
        };

        window.handleSignOut = async function () {
            try {
                await signOut(auth);
                await signInAnonymously(auth);
                showToast('Đã đăng xuất khỏi tài khoản.', 'info');
            } catch (err) {
                console.error(err);
            }
        };

        function updateCarrotBalanceUI() {
            const safeBal = Math.max(0, Number(userCarrotBalance || 0));
            const hBal = document.getElementById('header-carrot-balance');
            const vBal = document.getElementById('harvest-carrot-balance');
            const gBal = document.getElementById('gift-carrot-balance');
            if (hBal) hBal.textContent = safeBal;
            if (vBal) vBal.textContent = safeBal;
            if (gBal) gBal.textContent = safeBal;
            updateWaterAndGardenDisplay();
        }

        function listenUserWallet(email) {
            if (unsubUserWallet) {
                unsubUserWallet();
                unsubUserWallet = null;
            }
            if (!email || !isGoogleAccountLoggedIn()) {
                userCarrotBalance = 0;
                userWaterBalance = 0;
                userGardenStage = 0;
                userLastCheckinDate = '';
                userLastShareDate = '';
                userDailyShareCount = 0;
                updateCarrotBalanceUI();
                return;
            }

            // 1. Hiện ngay số dư ví đã lưu tạm (0.05 giây, không phải chờ mạng)
            const cacheKey = `carrot_wallet_cache_${email.trim().toLowerCase()}`;
            try {
                const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
                if (cached) {
                    userCarrotBalance = Number(cached.carrotBalance || 0);
                    userWaterBalance = Number(cached.waterBalance || 0);
                    userGardenStage = Number(cached.gardenStage || 0);
                    userLastCheckinDate = cached.lastCheckinDate || '';
                    userLastShareDate = cached.lastShareDate || '';
                    userDailyShareCount = Number(cached.dailyShareCount || 0);
                    updateCarrotBalanceUI();
                }
            } catch (e) {}

            // 2. Đồng bộ trực tiếp với Firestore ngầm đằng sau
            unsubUserWallet = onSnapshot(walletDocRefByEmail(email), (snap) => {
                if (snap.exists()) {
                    const data = snap.data();
                    userCarrotBalance = Number(data.carrotBalance || 0);
                    userWaterBalance = Number(data.waterBalance || 0);
                    userGardenStage = Number(data.gardenStage || 0);
                    userLastCheckinDate = data.lastCheckinDate || '';
                    userLastShareDate = data.lastShareDate || '';
                    userDailyShareCount = Number(data.dailyShareCount || 0);

                    try {
                        localStorage.setItem(cacheKey, JSON.stringify({
                            carrotBalance: userCarrotBalance,
                            waterBalance: userWaterBalance,
                            gardenStage: userGardenStage,
                            lastCheckinDate: userLastCheckinDate,
                            lastShareDate: userLastShareDate,
                            dailyShareCount: userDailyShareCount
                        }));
                    } catch (e) {}
                } else {
                    userCarrotBalance = 0;
                    userWaterBalance = 0;
                    userGardenStage = 0;
                    userLastCheckinDate = '';
                    userLastShareDate = '';
                    userDailyShareCount = 0;
                    try { localStorage.removeItem(cacheKey); } catch (e) {}
                }
                updateCarrotBalanceUI();
            });
        }

        function updateAuthUI() {
            const slot = document.getElementById('auth-header-slot');
            const harvestLabel = document.getElementById('harvest-user-label');
            const harvestLoginBtn = document.getElementById('harvest-login-prompt-btn');
            const proofAccountNote = document.getElementById('proof-account-note');

            if (isGoogleAccountLoggedIn()) {
                const myEmailLower = (currentUser.email || '').trim().toLowerCase();
                const isCTV = !isTeamAdmin() && giftItems.some(g =>
                    (g.creatorEmail && g.creatorEmail === myEmailLower) ||
                    (firebaseUser && g.creatorUid && g.creatorUid === firebaseUser.uid)
                );
                const adminBadge = isTeamAdmin()
                    ? `<span class="px-1.5 py-0.5 rounded bg-[#476038] text-white text-[10px] font-extrabold uppercase tracking-wider">ADMIN</span>`
                    : isCTV
                    ? `<span class="px-1.5 py-0.5 rounded bg-[#FFA239] text-white text-[10px] font-extrabold uppercase tracking-wider">CTV</span>`
                    : '';

                slot.innerHTML = `
                    <div class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FFFDF7] border border-[#FFA239]/60 shadow-sm">
                        <span class="w-5 h-5 rounded-full bg-[#FFA239] text-white font-bold text-[11px] flex items-center justify-center uppercase">
                            ${escapeHTML(currentUser.name.charAt(0))}
                        </span>
                        <span class="text-xs font-bold text-[#476038] max-w-[90px] truncate">${escapeHTML(currentUser.name)}</span>
                        ${adminBadge}
                        <button onclick="handleSignOut()" title="Đăng xuất" class="ml-1 text-[#808080] hover:text-[#FFA239] cursor-pointer">
                            <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
                        </button>
                    </div>
                `;
                if (harvestLabel) harvestLabel.textContent = `Tài khoản: ${currentUser.name} (${currentUser.email})`;
                if (harvestLoginBtn) harvestLoginBtn.classList.add('hidden');
                if (proofAccountNote) proofAccountNote.textContent = `Đang ghi nhận cho: ${currentUser.name} (${currentUser.email})`;
                const donorEmailInput = document.getElementById('donor-email');
                if (donorEmailInput && !donorEmailInput.value) donorEmailInput.value = currentUser.email;
            } else {
                slot.innerHTML = `
                    <button onclick="openAuthModal()"
                            class="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#FFFDF7] border border-[#FFA239]/60 text-[#476038] text-xs font-bold hover:bg-[#FFEDB9] transition cursor-pointer shadow-sm">
                        <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/>
                            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.5H12v4.8h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
                            <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z"/>
                            <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"/>
                        </svg>
                        <span>Đăng nhập</span>
                    </button>
                `;
                if (harvestLabel) harvestLabel.textContent = 'Chế độ ẩn danh (Đăng nhập Google hoặc Email để tích Giọt nước 💧, trồng Cà rốt 🥕 & đổi quà)';
                if (harvestLoginBtn) harvestLoginBtn.classList.remove('hidden');
                if (proofAccountNote) proofAccountNote.textContent = 'Bắt buộc đăng nhập tài khoản Google hoặc Email để tích lũy Giọt nước';
            }
            lucide.createIcons();
        }

        // =========================================================================
        // 4. LẮNG NGHE DỮ LIỆU FIRESTORE THỜI GIAN THỰC
        // =========================================================================
        let permissionBannerShown = false;

        function handleFirestorePermissionError(err) {
            if (err && err.code === 'permission-denied') {
                if (!permissionBannerShown) {
                    permissionBannerShown = true;
                    showToast('Lưu ý: Firestore đang chặn quyền truy cập. Hãy kiểm tra tab Quy tắc (Rules) trên Firebase Console!', 'info');
                }
                return;
            }
            console.warn('Firestore notice:', err?.message || err);
        }

let renderVoteProofsTimer = null;
function scheduleRenderVoteProofs() {
    clearTimeout(renderVoteProofsTimer);
    renderVoteProofsTimer = setTimeout(() => {
        renderVoteProofs();
    }, 150);
}

let adminListenersInitialized = false;
let historyLoadedOnce = false;
let renderVoteProofsTimer = null;

function scheduleRenderVoteProofs() {
    clearTimeout(renderVoteProofsTimer);
    renderVoteProofsTimer = setTimeout(() => {
        renderVoteProofs();
    }, 150);
}

// Hàm này CHỈ chạy khi xác nhận tài khoản là ADMIN
function initAdminRealtimeListeners() {
    if (adminListenersInitialized || !isCurrentUserAdmin) return;
    adminListenersInitialized = true;

    onSnapshot(publicCol('donation_audit_logs'), (snap) => {
        donationAuditLogs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        scheduleRenderVoteProofs();
    }, handleFirestorePermissionError);

    onSnapshot(publicCol('redemptions'), (snap) => {
        redemptions = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        if (!document.getElementById('activity-history-modal')?.classList.contains('hidden')) {
            renderActivityHistoryModalContent();
        }
    }, handleFirestorePermissionError);

    onSnapshot(publicCol('activity_logs'), (snap) => {
        activityLogs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        scheduleRenderVoteProofs();
        if (!document.getElementById('activity-history-modal')?.classList.contains('hidden')) {
            renderActivityHistoryModalContent();
        }
    }, handleFirestorePermissionError);
}

// Hàm này CHỈ đọc 1 LẦN khi người dùng/CTV bấm mở nút "Lịch sử"
async function loadHistoryLogsOnce() {
    if (isCurrentUserAdmin) {
        initAdminRealtimeListeners();
        return;
    }
    if (historyLoadedOnce) return;
    historyLoadedOnce = true;

    try {
        const [redSnap, actSnap] = await Promise.all([
            getDocs(publicCol('redemptions')),
            getDocs(publicCol('activity_logs'))
        ]);
        redemptions = redSnap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        activityLogs = actSnap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        renderActivityHistoryModalContent();
    } catch (err) {
        historyLoadedOnce = false;
        handleFirestorePermissionError(err);
    }
}

function initRealtimeListeners() {
    if (listenersInitialized || !auth.currentUser) return;
    listenersInitialized = true;

    // Nhóm 1 (Ưu tiên cao - nhẹ): Tải ngay để Trang chủ & Menu mượt tức thì
    onSnapshot(doc(db, 'artifacts', appId, 'public', 'data', 'stats', 'checkin'), (snap) => {
        totalCheckins = snap.exists() ? Number(snap.data().total || 0) : 0;
        const el = document.getElementById('total-checkin-count');
        if (el) el.textContent = totalCheckins.toLocaleString('vi-VN');
    }, handleFirestorePermissionError);

    onSnapshot(publicCol('gifts'), (snap) => {
        giftItems = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        renderGiftGallery();
        updateAuthUI();
    }, handleFirestorePermissionError);

    onSnapshot(publicCol('posts'), (snap) => {
        communityPosts = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        renderCommunityPosts();
    }, handleFirestorePermissionError);

    // Nhóm 2 (Chỉ những bảng cần cho người dùng chung)
    setTimeout(() => {
        onSnapshot(publicCol('cheers'), (snap) => {
            cheers = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
            renderCheers();
        }, handleFirestorePermissionError);

        onSnapshot(publicCol('donors'), (snap) => {
            donors = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
            renderDonors();
            scheduleRenderVoteProofs();
        }, handleFirestorePermissionError);

        onSnapshot(publicCol('vote_proofs'), (snap) => {
            voteProofs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
            scheduleRenderVoteProofs();
        }, handleFirestorePermissionError);

        onSnapshot(publicCol('social_quests'), (snap) => {
            socialQuests = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
            renderSocialQuests();
        }, handleFirestorePermissionError);

        onSnapshot(publicCol('wallets'), (snap) => {
            allWallets = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            scheduleRenderVoteProofs();
        }, handleFirestorePermissionError);
    }, 100);
}

        function renderAllSections() {
            renderCheers();
            renderDonors();
            renderVoteProofs();
            renderSocialQuests();
            renderGiftGallery();
            renderCommunityPosts();
        }

        onAuthStateChanged(auth, async (user) => {
            if (!user) {
                isCurrentUserAdmin = false;
                renderAllSections();
                try {
                    await signInAnonymously(auth);
                } catch (e) {
                    handleFirestorePermissionError(e);
                }
                return;
            }
            firebaseUser = user;

            if (!user.isAnonymous && user.email) {
                currentUser = {
                    uid: user.uid,
                    email: user.email,
                    name: user.displayName || user.email.split('@')[0],
                    photoURL: user.photoURL || ''
                };
                // 1. Hiện tên tài khoản & mở ví NGAY LẬP TỨC
                updateAuthUI();
                listenUserWallet(user.email);
                initRealtimeListeners();
                renderAllSections();

                // 2. Kiểm tra quyền Admin ngầm phía sau rồi cập nhật lại nút Admin
                verifyAdminRoleByUid(user.uid).then((isAdmin) => {
                    isCurrentUserAdmin = Boolean(isAdmin);
                    if (isCurrentUserAdmin) initAdminRealtimeListeners();    
                    updateAuthUI();
                    renderAllSections();
                }).catch((err) => {
                    console.error('Lỗi kiểm tra quyền Admin:', err);
                });
            } else {
                currentUser = null;
                isCurrentUserAdmin = false;
                updateAuthUI();
                listenUserWallet(null);
                initRealtimeListeners();
                renderAllSections();
            }
        });

        // =========================================================================
        // 5. MỤC 1: CHECK-IN (+1 GIỌT NƯỚC) & LỜI CHÚC (CẦN ADMIN DUYỆT)
        // =========================================================================
        const JUN_DAILY_QUOTES = [
            "Cứ tàn tàn thong dong làm mỗi ngày đến suốt cuộc đời là giỏi rồi.",
            "Khoảnh khắc đẹp thường rất chớp nhoáng, chỉ khi chúng ta tận hưởng nó bằng tất cả các giác quan thì ta sẽ chẳng bao giờ hối tiếc cả.",
            "Thanh xuân chẳng kể tuổi tác, chẳng đong đếm từng bước ngoặc. Nó là khoảnh khắc và sẽ luôn sống mãi nếu chúng ta thực sự bỏ đi những toan tính.",
            "Cả nhà hãy làm những việc mình thích nhé. Mình không giỏi thì mình làm lâu 1 chút, cỡ nào cũng xong thôi.",
            "Hãy tin Jun. Rồi một ngày khi các em buồn nhất, các em cũng sẽ thấy nỗi buồn của mình cũng chẳng đáng là bao.",
            "Khi mà bạn không cho bạn khóc, yếu đuối, thì sẽ có một năng lượng khác sẽ đến, thường là tức giận và cọc cằn. Nên là cứ khóc đi, Jun thấy nó bình thường. Mình phải khóc chứ, phải can đảm để khóc, khóc giải quyết được vấn đề, nó làm cho hơi thở của mình thoải mái hơn. Nếu mình mệt, mình buồn quá, thì hãy cứ khóc đi!",
            "Ai cũng có những ngày khó khăn, nhưng dù là khó khăn hay vui vẻ, thì có một điều mình chắc chắn với bạn đó là chuyện này nhất định sẽ qua…",
            "Nỗi buồn dù vĩ đại đến đâu rồi cũng hóa nhẹ tênh. Sự cô đơn dù đằng đẵng bao lâu rồi cũng hóa bình an.",
            "Mong rằng một ngày những trải nghiệm của em sẽ hóa thành chiếc áo giáp thật kiên cường để bảo vệ em giữa những khó khăn cuộc đời!",
            "Chậm lại một chút thôi, cậu sẽ thấy mọi thứ trên đời này, dù là những nỗi đau, cũng rất tuyệt diệu đấy.",
            "Có những mục tiêu rất lớn lao để vội vàng theo đuổi, nhưng không phải vì thế mà ta lại bỏ qua những điều khiến mình mỉm cười vu vơ.",
            "Dũng cảm nhất của Jun là có thể đối xử với người thân tốt như đối với người ngoài.",
            "Mong những sóng gió em gặp đều sẽ đưa con thuyền của em đến những nơi thật bình yên!",
            "Mong những bâng khuâng của em sẽ hóa thành những niềm vui thật đẹp",
            "Anh mong dù là lựa chọn nào thì em đều sẽ hoàn thành xuất sắc.",
            "Sau những trải nghiệm không mong muốn chắc chắn ta mới cảm nhận được sự bình an! Mong em mỉm cười trong giông tố!",
            "Sau nỗi buồn chắc chắn sẽ là hạnh phúc! Mong em 1 ngày nhận ra nỗi buồn và niềm vui chẳng hề khác nhau.",
            "Mong em sẽ có niềm tin vững chắc vào trực giác của mình! Những nơi em đến - anh hy vọng sẽ tràn ngập yêu thương!",
            "Hãy như cây Huỳnh Điệp, mạnh mẽ - chân thành và vươn lên trong giông bão! Rồi một ngày những chân thành sẽ hóa cánh bướm lung linh.",
            "Lựa chọn nào cũng được miễn là nó giúp em mỉm cười khi nhắc đến!",
            "Trái Đất giống như một toa tàu, mà còn rất nhiều hành tinh - những toa tàu khác, trạm khác nữa. Khi rời toa tàu này, ta chỉ đơn giản là sang toa khác. Vì chúng ta vốn chẳng cần một mục đích nào quá lớn lao. Chỉ cần biết tận hưởng, biết chill với công việc mình làm, hay thậm chí là với cả những nỗi đau đang trải qua.",
            "Jun mong cả nhà sẽ cố gắng học cách yêu thích những việc mình làm. Cuộc sống này có những thứ không như ý. Nhưng khi mình thật sự yêu một điều gì đó rồi, những ngày khó khăn cũng chỉ là một phần của điều mình yêu, chứ không còn là lý do để mình từ bỏ nó.",
            "Jun cám ơn vườn mình đã luôn yêu thương và bên cạnh Jun nhen.",
            "Trưởng thành có đáng sợ không? Không đâu! Nếu ai sợ thì anh Jun đảm bảo mọi thứ rất tuyệt vời!",
            "Áp lực cũng vui vì mình lại có một trách nhiệm để sống! Còn gì tuyệt vời hơn khi hành trình của bạn có mục đích rõ ràng.",
            "Dù có thế nào cũng phải cố gắng sống thật ý nghĩa, bởi lẽ cuộc đời là một quyển sách đặc biệt chẳng ai biết trước mục lục cả.",
            "Cuộc sống muôn hình vạn trạng, không ai biết điều gì đang đợi ta ở phía trước. Nhưng cho dù có ở trong hoàn cảnh như thế nào, hãy cứ sống một cuộc đời thật ý nghĩa, sống là chính mình, tận hưởng và tận hiến.",
            "Cuộc sống rất ngắn ngủi. Hãy làm hết mình những gì mình muốn và không sợ bất cứ điều gì.",
            "Mình vẫn sẽ đón nắng mới phía bên kia chân đồi, nhưng mình vẫn sẽ đón lấy mưa gió phía bên đây chân đồi.",
            "Tình yêu đẹp nhất đôi khi đến từ sự dũng cảm đặt niềm tin vào điều mong manh nhất.",
            "Bình yên phải đến từ bản thân bạn, từ bên trong, không phải đến từ bất kỳ một ai khác!",
            "Mình chỉ cần tốt hơn ngày hôm qua một chút, một chút thôi! 1% thôi cũng được. Rồi đến ngày, mình chạm đỉnh lúc nào không hay.",
            "Bạn có thất vọng về bản thân thế nào, thì cũng nhớ rằng dấu vân tay của bạn là duy nhất, sự hiện diện của bạn trên đời này luôn có ý nghĩa dù bạn có chấp nhận hay là không.",
            "Hãy thử một ngày cho phép mình bé lại và làm những việc ngốc nghếch, thậm chí là hết lòng với một nỗi buồn mà chúng ta đã tự ôm ấp nó quá lâu để rồi chai sạn lúc nào không hay.",
            "Jun mong khán giả nhà mình sẽ là những chiếc gai xinh yêu biết bảo vệ điều mình yêu thương, nhưng cũng là những bông hoa biết dịu dàng với người khác.",
            "Ai làm gì làm. Mình cứ làm việc, ăn chơi vui vẻ yêu đời như một bông hoa là được nha.",
            "Cả nhà mỗi ngày hãy tìm gì vui để quan tâm nha. Còn lỡ như Jun không làm mọi người vui thì cả nhà ráng ráng xíu, tập làm quen và uống trà với nó, không uống được thì đi uống sinh tố - uống cà phê. Nói chung hãy luôn giữ năng lượng tích cực - vui khỏe mỗi ngày.",
            "Hành trình nào cũng có ý nghĩa của nó. Hãy tin là như vậy nha.",
            "Mình hay lo mấy cái tương lai nhưng rồi nó cũng sẽ là cái hôm qua nhanh thôi. Không đủ tốt như mình kì vọng thì cũng có cái hay. Chưa thì mình làm tiếp như việc mình vẫn đang đi lên một ngọn dốc, mà dù có đi xuống thì phía bên kia chân đồi vẫn có nắng sớm đang chờ. Nên là miễn có đi là được!",
            "Cuộc sống tưởng vô tận nhưng thật chất vô cùng ngắn ngủi, chỉ có khi hết lòng mình sẽ thấy mọi khoảnh khắc là mãi mãi!",
            "Đời là vô thường, quay đi một khắc là người ta đã hóa tro tàn. Hãy luôn trân trọng những người yêu thương cả nhà nhen.",
            "Jun hy vọng khi áp lực quá cả nhà sẽ mở bài hát Chú Ếch Hết Buồn của Jun lên để nghe rồi sẽ có câu trả lời thật nhẹ nhàng cho riêng mình.",
            "Một nhân cách ngây thơ vẫn tồn tại khi mọi người tự tin và nuôi dưỡng nó.",
            "Hãy làm những gì mình thích. Cuộc sống tưởng chừng như đủ đầy an toàn rồi nhưng mà thật ra ngoài kia hoặc bên trong chúng ta còn nhiều thứ khám phá lắm.",
            "Ngẩng đầu lên sẽ thấy bầu trời dù nắng hay mưa vẫn rất đẹp!",
            "Có những thứ trẻ con ngô nghê với người này nhưng với người khác nó lại là điều thú vị. Sống là phải trải nghiệm và học hỏi.",
            "Không có bữa tiệc nào không tàn, chỉ mong tất cả chúng ta sẽ là một trong những phút giây ngắn ngủi cuối cùng.",
            "Rồi một ngày mọi sự cố gắng của mình sẽ nở hoa.",
            "Cuộc sống đã luôn sắp đặt như thế cho mỗi chúng ta. Đôi lúc hay ngước lên hỏi vì sao... nhưng sau này mình sẽ hiểu, ko có cái này thì sẽ ko có cái kia xảy ra."
        ];

        function getSavedJunQuotes() {
            try {
                return JSON.parse(localStorage.getItem('jun_saved_quotes') || '[]');
            } catch (e) {
                return [];
            }
        }

        function pickUniqueRandomJunQuote(allQuotes = JUN_QUOTES) {
            if (!Array.isArray(allQuotes) || allQuotes.length === 0) return '';

            // Lấy danh sách lời chúc người dùng đã nhận (dùng hàm sẵn có của web)
            const saved = typeof getSavedJunQuotes === 'function' ? getSavedJunQuotes() : [];
            const savedTexts = new Set(
                saved.map(item => (typeof item === 'string' ? item : item.text || item.quote || '').trim())
            );

            // Lọc ra những câu CHƯA TỪNG nhận
            const available = allQuotes.filter(q => {
                const text = (typeof q === 'string' ? q : q.text || q.quote || '').trim();
                return text && !savedTexts.has(text);
            });

            // Nếu còn câu chưa nhận -> random trong nhóm chưa nhận
            // Nếu đã nhận HẾT tất cả -> quay lại random toàn bộ để không bị lỗi
            const pool = available.length > 0 ? available : allQuotes;
            return pool[Math.floor(Math.random() * pool.length)];
        }
              
                window.openJunQuoteModal = function (showReward = true) {
            const modal = document.getElementById('jun-quote-modal');
            const quoteText = document.getElementById('jun-quote-text');
            const rewardBadge = document.getElementById('jun-quote-reward-badge');
            if (!modal || !quoteText) return;

            const today = getTodayStr();
            const saved = getSavedJunQuotes();
            let todayItem = saved.find(item => item.date === today);

            if (!todayItem) {
                const usedTexts = new Set(saved.map(item => item.text));
                const remaining = JUN_DAILY_QUOTES.filter(q => !usedTexts.has(q));
                const pool = remaining.length > 0 ? remaining : JUN_DAILY_QUOTES;
                const picked = pool[Math.floor(Math.random() * pool.length)];

                todayItem = { date: today, text: picked, createdAtMs: Date.now() };
                saved.unshift(todayItem);
                localStorage.setItem('jun_saved_quotes', JSON.stringify(saved));
            }

            quoteText.textContent = `“${todayItem.text}”`;
            if (rewardBadge) rewardBadge.classList.toggle('hidden', !showReward);
            modal.classList.remove('hidden');
        };

        window.closeJunQuoteModal = function () {
            document.getElementById('jun-quote-modal')?.classList.add('hidden');
        };

                window.handleCarrotCheckin = async function () {
            const today = getTodayStr();
            const todayKey = `carrot_checkin_${today}`;

            if (isGoogleAccountLoggedIn() && userLastCheckinDate === today) {
                showToast('Hôm nay bạn đã điểm danh nhận +1 Giọt nước rồi! Quay lại vào ngày mai nhé.', 'info');
                return;
            }
            if (!isGoogleAccountLoggedIn() && localStorage.getItem(todayKey)) {
                showToast('Hôm nay bạn đã check-in rồi! Đăng nhập tài khoản để tích trữ Giọt nước nhé.', 'info');
                return;
            }

            let loggedIn = isGoogleAccountLoggedIn();
            try {
                await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'stats', 'checkin'), {
                    total: increment(1)
                }, { merge: true });
                localStorage.setItem(todayKey, '1');

                if (loggedIn) {
                    const ref = walletDocRefByEmail(currentUser.email);
                    await setDoc(ref, {
                        email: currentUser.email.trim().toLowerCase(),
                        name: currentUser.name || currentUser.email.split('@')[0],
                        waterBalance: increment(1),
                        lastCheckinDate: today,
                        updatedAtMs: Date.now()
                    }, { merge: true });

                    await recordUserActivityLog(
                        currentUser.email,
                        'WATER',
                        1,
                        'Điểm danh hàng ngày',
                        `Ngày ${today}`
                    );
                    showToast('Điểm danh thành công! +1 Giọt nước 💧 đã cộng vào ví của bạn.', 'success');
                } else {
                    showToast('Đã ghi nhận lượt điểm danh cộng đồng! (Đăng nhập tài khoản để nhận +1 Giọt nước 💧)', 'success');
                }
            } catch (err) {
                console.error(err);
                showToast('Không thể check-in lúc này, thử lại sau nhé!', 'error');
                return;
            }

            // Mở popup lời chúc tách riêng để nếu có lỗi hiển thị lời chúc thì không báo lỗi check-in
            try {
                openJunQuoteModal(loggedIn);
            } catch (quoteErr) {
                console.error('Lỗi mở lời chúc:', quoteErr);
            }
        };

        window.submitCheerMessage = async function (e) {
            e.preventDefault();
            const name = document.getElementById('cheer-name').value.trim();
            const message = document.getElementById('cheer-message').value.trim();
            if (!name || !message) return;

            const autoApprove = isTeamAdmin();
            try {
                await addDoc(publicCol('cheers'), {
                    name,
                    message,
                    creatorUid: firebaseUser ? firebaseUser.uid : '',
                    status: autoApprove ? 'APPROVED' : 'PENDING',
                    createdAtMs: Date.now()
                });
                e.target.reset();
                showToast(
                    autoApprove ? 'Đã đăng lời chúc!' : 'Đã gửi lời chúc! Chờ Team Vote duyệt hiển thị.',
                    'success'
                );
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi gửi lời chúc!', 'error');
            }
        };

        window.approveCheer = async function (id) {
            if (!isTeamAdmin()) return;
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cheers', id), { status: 'APPROVED' });
            showToast('Đã duyệt hiển thị lời chúc!', 'success');
        };

        window.deleteCheer = async function (id) {
            if (!isTeamAdmin()) return;
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cheers', id));
            showToast('Đã xóa lời chúc.', 'info');
        };

        function renderCheers() {
            const listEl = document.getElementById('cheers-list');
            const pendingSec = document.getElementById('pending-cheers-section');
            const pendingList = document.getElementById('pending-cheers-list');
            if (!listEl) return;

            const admin = isTeamAdmin();
            const approved = cheers.filter(c => c.status === 'APPROVED');
            const pending = cheers.filter(c => c.status !== 'APPROVED');
            const myPending = !admin && firebaseUser
                ? pending.filter(c => c.creatorUid && c.creatorUid === firebaseUser.uid)
                : [];

            const displayCheers = [...approved, ...myPending];

            if (displayCheers.length === 0) {
                listEl.innerHTML = `<div class="sm:col-span-2 lg:col-span-3 text-center py-6 text-xs text-[#808080]">Chưa có lời chúc nào được hiển thị. Hãy là Carrot đầu tiên gửi lời cổ vũ cho Jun Phạm nhé!</div>`;
            } else {
                listEl.innerHTML = displayCheers.map(c => {
                    const isPendingItem = c.status !== 'APPROVED';
                    return `
                        <div class="p-3.5 rounded-2xl bg-[#FFEDB9]/75 border ${isPendingItem ? 'border-dashed border-[#476038]' : 'border-[#FFA259]/50'} flex items-start justify-between gap-2">
                            <div class="space-y-1">
                                <div class="flex items-center gap-1.5">
                                    <span class="text-xs">🧡</span>
                                    <p class="text-xs font-extrabold text-[#476038]">${escapeHTML(c.name)}</p>
                                    ${isPendingItem ? `<span class="px-1.5 py-0.5 rounded bg-[#476038] text-white text-[9px] font-bold">Chờ duyệt</span>` : ''}
                                </div>
                                <p class="text-xs text-[#6F4E37] leading-relaxed">“${escapeHTML(c.message)}”</p>
                            </div>
                            ${admin ? `<button onclick="deleteCheer('${c.id}')" class="text-[11px] font-bold text-red-600 hover:underline shrink-0 cursor-pointer">Xóa</button>` : ''}
                        </div>
                    `;
                }).join('');
            }

            if (admin && pending.length > 0 && pendingSec && pendingList) {
                pendingSec.classList.remove('hidden');
                pendingList.innerHTML = pending.map(c => `
                    <div class="p-2.5 rounded-xl bg-white border border-[#476038]/25 flex items-center justify-between gap-2 text-xs">
                        <div class="flex items-start gap-2.5 min-w-0">
                            <input type="checkbox" data-batch-type="CHEER" value="${c.id}" class="mt-0.5 accent-[#476038] cursor-pointer shrink-0">
                            <div>
                                <strong class="text-[#476038]">${escapeHTML(c.name)}:</strong>
                                <span class="text-[#6F4E37]">“${escapeHTML(c.message)}”</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button onclick="approveCheer('${c.id}')" class="px-2.5 py-1 rounded-lg bg-[#808000] text-white font-bold cursor-pointer">Duyệt</button>
                            <button onclick="deleteCheer('${c.id}')" class="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer">Xóa</button>
                        </div>
                    </div>
                `).join('');
            } else if (pendingSec) {
                pendingSec.classList.add('hidden');
            }
        }

        // =========================================================================
        // 6. MỤC 2: THU HOẠCH CARROT (DONATE 50.000đ = 1 CARROT & NHIỀU ẢNH)
        // =========================================================================
        const GOOGLE_SHEET_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbwJARNDzb6QlEDrxKJCxLbmw2_VERrz-qs5RD6ILx6gfLdq5LdqbZJawD5JGr075WXw/exec';
async function updateGoogleSheetStatus(target, { email = '', name = '', value = 0, status = 'Đã duyệt' }) {
            if (!GOOGLE_SHEET_WEBHOOK_URL || GOOGLE_SHEET_WEBHOOK_URL.includes('DÁN_LINK')) return;
            try {
                await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        type: 'UPDATE_STATUS',
                        target, // 'DONATE' hoặc 'VOTE'
                        email,
                        name,
                        value,
                        status  // 'Đã duyệt' hoặc 'Từ chối' hoặc 'Trùng bill'
                    })
                });
            } catch (err) {
                console.warn('Sheet status sync warning:', err);
            }
        }

        async function sendRejectEmailNotification({ email, name, itemType, reason }) {
            if (!email || !String(email).includes('@')) return;
            if (!GOOGLE_SHEET_WEBHOOK_URL || GOOGLE_SHEET_WEBHOOK_URL.includes('DÁN_LINK')) return;
            try {
                await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        type: 'SEND_REJECT_EMAIL',
                        email,
                        name,
                        itemType,
                        reason
                    })
                });
            } catch (err) {
                console.warn('Reject email warning:', err);
            }
        }
        
        function sendToGoogleSheet(payload) {
            if (!GOOGLE_SHEET_WEBHOOK_URL || GOOGLE_SHEET_WEBHOOK_URL.includes('DÁN_LINK')) return;
            fetch(GOOGLE_SHEET_WEBHOOK_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(payload)
            }).catch(err => console.warn('Google Sheet sync skipped:', err));
        }

        window.submitDonationConfirm = async function (e) {
            e.preventDefault();
            const name = document.getElementById('donor-name').value.trim();
            const amount = document.getElementById('donor-amount').value.trim();
            const email = document.getElementById('donor-email').value.trim().toLowerCase();
            const note = document.getElementById('donor-note').value.trim();
            const driveLink = document.getElementById('donor-drive').value.trim();

            if (!name || !amount) return;
            if (selectedDonorImages.length === 0 && !driveLink) {
                showToast('Vui lòng chọn ít nhất 1 ảnh sao kê hoặc dán link Google Drive!', 'error');
                return;
            }

            const primaryImage = selectedDonorImages[0] || driveLink;
            const allImages = selectedDonorImages.length > 0 ? [...selectedDonorImages] : [driveLink];
            const bonusCarrots = Math.floor(Math.max(0, Number(amount)) / 50000);
            const autoApprove = isTeamAdmin();

            try {
                const donorDoc = await addDoc(publicCol('donors'), {
                    name,
                    note,
                    creatorUid: firebaseUser ? firebaseUser.uid : '',
                    status: autoApprove ? 'APPROVED' : 'PENDING',
                    createdAtMs: Date.now()
                });

                await addDoc(publicCol('donation_audit_logs'), {
                    donorDocId: donorDoc.id,
                    name,
                    amount,
                    email,
                    bonusCarrots,
                    approvedCarrots: autoApprove ? bonusCarrots : 0,
                    note,
                    proof: primaryImage,
                    proofImages: allImages,
                    createdAtMs: Date.now()
                });

                sendToGoogleSheet({ type: 'DONATE', name, amount, email, note, images: allImages });

                if (autoApprove && email && bonusCarrots > 0) {
                    await applyCarrotRewardAndLog(
                        email,
                        bonusCarrots,
                        'Đổi minh chứng Donate',
                        `Ủng hộ ${Number(amount).toLocaleString('vi-VN')}đ`,
                        name
                    );
                }

                e.target.reset();
                selectedDonorImages = [];
                renderDonorMultiImagesPreview();
                updateDonorCarrotPreview();

                showToast(
                    autoApprove
                        ? `Đã cập nhật lên Bảng Tri Ân${email && bonusCarrots > 0 ? ` & cộng +${bonusCarrots} 🥕` : ''}!`
                        : `Đã gửi xác nhận đóng góp với ${allImages.length} ảnh! Chờ Team đối soát & hiển thị lên Bảng Tri Ân.`,
                    'success'
                );
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi gửi xác nhận đóng góp! Nếu gửi quá nhiều ảnh nặng cùng lúc, hãy chia thành 2 lần gửi nhé.', 'error');
            }
        };

        window.approveDonor = async function (id, customCarrotAmount = null) {
            if (!isTeamAdmin()) return;
            const d = donors.find(item => item.id === id);
            if (!d || d.status === 'APPROVED') return;

            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'donors', id), {
                status: 'APPROVED',
                approvedBy: currentUser.email,
                approvedAtMs: Date.now()
            });

            const audit = donationAuditLogs.find(a => a.donorDocId === id);
            const defaultCarrots = audit ? Math.floor(Math.max(0, Number(audit.amount || 0)) / 50000) : 0;
            const finalCarrots = customCarrotAmount !== null ? Math.max(0, Number(customCarrotAmount)) : defaultCarrots;

            updateGoogleSheetStatus('DONATE', {
                email: (audit && audit.email) || d.email || '',
                name: (audit && audit.name) || d.name || '',
                value: (audit && audit.amount) || d.amount || 0,
                status: 'Đã duyệt'
            });
            if (audit) {
                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'donation_audit_logs', audit.id), {
                    approvedCarrots: finalCarrots,
                    approvedBy: currentUser.email,
                    approvedAtMs: Date.now()
                });
            }

            if (audit && audit.email && finalCarrots > 0) {
                await applyCarrotRewardAndLog(
                    audit.email,
                    finalCarrots,
                    'Đổi minh chứng Donate',
                    `Ủng hộ ${Number(audit.amount || 0).toLocaleString('vi-VN')}đ`,
                    d.name
                );
                showToast(`Đã duyệt lên Bảng Tri Ân & cộng +${finalCarrots} 🥕 cho ${audit.email}!`, 'success');
            } else {
                showToast('Đã duyệt hiển thị lên Bảng Tri Ân!', 'success');
            }
        };

        window.deleteDonor = async function (id) {
            if (!isTeamAdmin()) return;
            const d = donors.find(item => item.id === id);
            const audit = donationAuditLogs.find(a => a.donorDocId === id);
            if (d) {
                updateGoogleSheetStatus('DONATE', {
                    email: (audit && audit.email) || d.email || '',
                    name: (audit && audit.name) || d.name || '',
                    value: Number((audit && audit.amount) || d.amount || 0),
                    status: 'Trùng bill'
                });
            }
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'donors', id));
            showToast('Đã xóa lượt ủng hộ.', 'info');
        };

        function renderDonors() {
            const listEl = document.getElementById('donors-list');
            const countBadge = document.getElementById('approved-donors-count');
            const pendingSec = document.getElementById('pending-donors-section');
            const pendingList = document.getElementById('pending-donors-list');
            if (!listEl) return;

            const approved = donors.filter(d => d.status === 'APPROVED');
            const pending = donors.filter(d => d.status !== 'APPROVED' && d.status !== 'REJECTED');

            if (countBadge) {
                countBadge.textContent = `${approved.length} lượt đóng góp`;
            }

            if (approved.length === 0) {
                listEl.innerHTML = `<div class="sm:col-span-2 text-center py-6 text-xs text-[#808080]">Chưa có lượt đóng góp nào được công khai.</div>`;
            } else {
                listEl.innerHTML = approved.map(d => `
                    <div class="bg-[#FFEDB9] border border-[#FFA239]/55 rounded-2xl p-3.5 flex items-start justify-between gap-2">
                        <div class="space-y-1">
                            <div class="flex items-center gap-1.5">
                                <span class="text-sm">🥕</span>
                                <p class="text-xs sm:text-sm font-bold text-[#476038]">${escapeHTML(d.name)}</p>
                            </div>
                            <p class="text-xs text-[#6F4E37] leading-relaxed">“${escapeHTML(d.note)}”</p>
                        </div>
                        ${isTeamAdmin() ? `<button onclick="deleteDonor('${d.id}')" class="text-[11px] font-bold text-red-600 hover:underline shrink-0 cursor-pointer">Xóa</button>` : ''}
                    </div>
                `).join('');
            }

            if (isTeamAdmin() && pending.length > 0 && pendingSec && pendingList) {
                pendingSec.classList.remove('hidden');
                pendingList.innerHTML = pending.map(d => {
                    const audit = donationAuditLogs.find(a => a.donorDocId === d.id) || {};
                    const imgCount = Array.isArray(audit.proofImages) ? audit.proofImages.length : (audit.proof ? 1 : 0);
                    return `
                        <div onclick="openAdminReviewModal('DONOR', '${d.id}')" class="p-3 rounded-xl bg-white hover:bg-[#FFEDB9]/60 border border-[#476038]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs cursor-pointer transition">
                            <div class="flex items-start gap-2.5 min-w-0 flex-1">
                                <input type="checkbox" data-batch-type="DONOR" value="${d.id}" onclick="event.stopPropagation()" class="mt-1 accent-[#476038] cursor-pointer shrink-0">
                                <div class="min-w-0">
                                    <p class="font-bold text-[#476038]">🥕 ${escapeHTML(d.name)} <span class="text-[10px] text-[#FFA239] underline ml-1">(Xem ${imgCount} ảnh & sửa số 🥕)</span></p>
                                    <p class="text-[#6F4E37] truncate">“${escapeHTML(d.note)}”</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center justify-end gap-1.5 shrink-0" onclick="event.stopPropagation()">
                                <button onclick="approveDonor('${d.id}')" class="px-2.5 py-1 rounded-lg bg-[#808000] text-white font-bold cursor-pointer">Duyệt</button>
                                <button onclick="deleteDonor('${d.id}')" class="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer">Xóa</button>
                                <button onclick="rejectSubmission('donors', '${d.id}', 'minh chứng donate')" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold cursor-pointer">Từ chối</button>
                            </div>
                        </div>
                    `;
                }).join('');
            } else if (pendingSec) {
                pendingSec.classList.add('hidden');
            }
        }

        // =========================================================================
        // 7. MỤC 3: VƯỜN ƯƠM CARROT (1 VOTE = 3 ĐIỂM = 3 GIỌT NƯỚC & TOP 20)
        // =========================================================================
        window.updateConvertedCarrotPreview = function () {
            const rawPoints = parseInt(document.getElementById('proof-points')?.value || '0', 10);
            const previewEl = document.getElementById('proof-converted-preview');
            if (!previewEl) return;
            const safePts = Math.max(0, rawPoints);
            const votes = Math.floor(safePts / 3);
            if (safePts < 3) {
                previewEl.textContent = 'Cần tối thiểu 3 điểm bình chọn (= 1 lượt vote) để nhận 3 Giọt nước 💧';
                previewEl.className = 'text-[11px] font-bold text-red-600 mt-1';
            } else {
                previewEl.textContent = `Quy đổi tương đương: ${votes} lượt vote (${safePts} điểm) = +${safePts} Giọt nước 💧`;
                previewEl.className = 'text-[11px] font-bold text-[#808000] mt-1';
            }
        };

        window.submitVoteProof = async function (e) {
            e.preventDefault();
            if (!isGoogleAccountLoggedIn()) {
                openAuthModal();
                showToast('Bạn cần đăng nhập tài khoản để tích lũy Giọt nước!', 'info');
                return;
            }

            const username = document.getElementById('proof-username').value.trim();
            const rawPoints = parseInt(document.getElementById('proof-points').value, 10);
            const driveLink = document.getElementById('proof-drive').value.trim();
            if (!username) return;

            if (rawPoints < 3) {
                showToast('Cần tối thiểu 3 điểm bình chọn (= 1 lượt vote = 3 Giọt nước)!', 'error');
                return;
            }
            if (selectedProofImages.length === 0 && !driveLink) {
                showToast('Vui lòng chọn ít nhất 1 ảnh minh chứng hoặc dán link Google Drive!', 'error');
                return;
            }

            const primaryImage = selectedProofImages[0] || driveLink;
            const allImages = selectedProofImages.length > 0 ? [...selectedProofImages] : [driveLink];
            const autoApprove = isTeamAdmin();

            try {
                await addDoc(publicCol('vote_proofs'), {
                    username,
                    userEmail: currentUser.email,
                    creatorUid: firebaseUser.uid,
                    rawPoints,
                    waterEarned: rawPoints,
                    points: Math.floor(rawPoints / 15),
                    proofImage: primaryImage,
                    proofImages: allImages,
                    driveLink,
                    status: autoApprove ? 'APPROVED' : 'PENDING',
                    createdAtMs: Date.now()
                });

                sendToGoogleSheet({
                    type: 'VOTE',
                    name: username,
                    email: currentUser.email,
                    points: rawPoints,
                    images: allImages,
                    proofInfo: selectedProofImages.length > 0 ? `${selectedProofImages.length} ảnh đính kèm` : driveLink
                });

                if (autoApprove) {
                    await applyWaterRewardAndLog(
                        currentUser.email,
                        rawPoints,
                        'Đổi minh chứng Vote',
                        `${rawPoints} điểm bình chọn`,
                        { name: username }
                    );
                }

                e.target.reset();
                document.getElementById('proof-points').value = '3';
                selectedProofImages = [];
                renderProofMultiImagesPreview();
                updateConvertedCarrotPreview();

                showToast(
                    autoApprove
                        ? `Admin đã duyệt trực tiếp! +${rawPoints} Giọt nước 💧 đã cộng vào ví.`
                        : `Đã gửi minh chứng ${rawPoints} điểm (= +${rawPoints} 💧) với ${allImages.length} ảnh! Chờ Team Vote duyệt.`,
                    'success'
                );
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi gửi minh chứng vote! Nếu gửi quá nhiều ảnh nặng cùng lúc, hãy chia thành 2 lần gửi nhé.', 'error');
            }
        };

        window.approveVoteProof = async function (proofId, customWaterAmount = null) {
            if (!isTeamAdmin()) return;
            const item = voteProofs.find(p => p.id === proofId);
            if (!item || item.status === 'APPROVED') return;

            const defaultWater = Number(item.waterEarned || item.rawPoints || (Number(item.points || 0) * 3) || 0);
            const waterToAdd = customWaterAmount !== null ? Math.max(0, Number(customWaterAmount)) : defaultWater;

            try {
                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vote_proofs', proofId), {
                    status: 'APPROVED',
                    waterEarned: waterToAdd,
                    approvedBy: currentUser.email,
                    approvedAtMs: Date.now()
                });
                if (item.userEmail && waterToAdd > 0) {
                    await applyWaterRewardAndLog(
                        item.userEmail,
                        waterToAdd,
                        'Đổi minh chứng Vote',
                        `Duyệt ${waterToAdd} điểm bình chọn`,
                        { name: item.username || item.userEmail.split('@')[0] }
                    );
                }
                showToast(`Đã duyệt phiếu & cộng +${waterToAdd} Giọt nước 💧 cho ${item.username}!`, 'success');
                updateGoogleSheetStatus('VOTE', {
                    email: item.userEmail || '',
                    name: item.username || '',
                    value: 0,
                    status: 'Đã duyệt'
                });
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi duyệt phiếu vote!', 'error');
            }
        };

        window.deleteVoteProof = async function (proofId) {
            if (!isTeamAdmin()) return;
            const p = voteProofs.find(item => item.id === proofId);
            if (p) {
                updateGoogleSheetStatus('VOTE', {
                    email: p.userEmail || '',
                    name: p.username || '',
                    value: Number(p.points || p.rawPoints || 0),
                    status: 'Trùng proof'
                });
            }
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'vote_proofs', proofId));
            showToast('Đã xóa phiếu minh chứng.', 'info');
        };

                window.editUserCarrotsFromTop20 = async function (email, displayName, currentTopCarrots) {
            if (!isTeamAdmin()) return;
            const safeEmail = String(email || '').trim().toLowerCase();
            if (!safeEmail) return;

            const input = prompt(
                `Nhập số Carrot MỚI cho "${displayName}" (${safeEmail}):\n(Hiện trên Top 20: ${currentTopCarrots} 🥕)`,
                String(currentTopCarrots)
            );
            if (input === null) return; // Người dùng bấm Hủy

            const nextCarrots = Math.max(0, parseInt(input.trim(), 10));
            if (isNaN(nextCarrots)) {
                showToast('Vui lòng nhập một số nguyên hợp lệ!', 'error');
                return;
            }

            const delta = nextCarrots - Number(currentTopCarrots || 0);
            if (delta === 0) {
                showToast(`Số Carrot giữ nguyên (${nextCarrots} 🥕).`, 'info');
                return;
            }

            try {
                // 1. Cập nhật ví người dùng (cộng/trừ đúng phần chênh lệch)
                const walletSnap = allWallets.find(w => (w.email || '').trim().toLowerCase() === safeEmail);
                const oldWalletBalance = Number(walletSnap?.carrotBalance || 0);
                const nextWalletBalance = Math.max(0, oldWalletBalance + delta);

                await setDoc(walletDocRefByEmail(safeEmail), {
                    email: safeEmail,
                    carrotBalance: nextWalletBalance,
                    updatedAtMs: Date.now()
                }, { merge: true });

                // 2. Ghi log điều chỉnh để Top 20 tự động cộng/trừ khớp chính xác
                await recordUserActivityLog(
                    safeEmail,
                    'CARROT',
                    delta,
                    'Admin điều chỉnh Carrot (Top 20)',
                    `Cập nhật từ ${currentTopCarrots} 🥕 → ${nextCarrots} 🥕`
                );

                showToast(
                    `Đã cập nhật "${displayName}" từ ${currentTopCarrots} 🥕 → ${nextCarrots} 🥕 (Ví: ${nextWalletBalance} 🥕)!`,
                    'success'
                );
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi cập nhật số Carrot!', 'error');
            }
        };

        window.removeUserFromTop20 = async function (email, displayName) {
            if (!isTeamAdmin()) return;
            const safeEmail = (email || '').trim().toLowerCase();
            if (!safeEmail) return;

            try {
                const userCarrotLogs = activityLogs.filter(
                    log => (log.userEmail || '').trim().toLowerCase() === safeEmail && log.currencyType === 'CARROT'
                );
                for (const log of userCarrotLogs) {
                    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'activity_logs', log.id));
                }

                await setDoc(walletDocRefByEmail(safeEmail), {
                    email: safeEmail,
                    carrotBalance: 0,
                    updatedAtMs: Date.now()
                }, { merge: true });

                showToast(`🗑️ Đã xóa "${displayName}" khỏi Bảng Vàng Top 20!`, 'info');
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi xóa kết quả khỏi Bảng Vàng Top 20!', 'error');
            }
        };

                function renderVoteProofs() {
            const listEl = document.getElementById('vote-proofs-list');
            const pendingSec = document.getElementById('pending-proofs-section');
            const pendingList = document.getElementById('pending-proofs-list');
            if (!listEl) return;

            const admin = isTeamAdmin();
            const pendingProofs = voteProofs.filter(p => p.status !== 'APPROVED' && p.status !== 'REJECTED');

            if (admin && pendingProofs.length > 0 && pendingSec && pendingList) {
                pendingSec.classList.remove('hidden');
                pendingList.innerHTML = pendingProofs.map(p => {
                    const waterVal = Number(p.waterEarned || p.rawPoints || (Number(p.points || 0) * 3) || 0);
                    const imgCount = Array.isArray(p.proofImages) ? p.proofImages.length : 1;
                    return `
                        <div onclick="openAdminReviewModal('PROOF', '${p.id}')" class="p-3 rounded-xl bg-white hover:bg-[#FFEDB9]/60 border border-[#476038]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs cursor-pointer transition">
                            <div class="flex items-start gap-2.5 min-w-0 flex-1">
                                <input type="checkbox" data-batch-type="PROOF" value="${p.id}" onclick="event.stopPropagation()" class="mt-1 accent-[#476038] cursor-pointer shrink-0">
                                <div class="min-w-0">
                                    <p class="font-bold text-[#476038] break-words">
                                        💧 ${escapeHTML(p.username)}
                                        <span class="px-2 py-0.5 rounded-full bg-[#38BDF8] text-white text-[10px] font-extrabold ml-1">+${waterVal} 💧</span>
                                        <span class="text-[10px] text-[#476038] underline ml-1">(Xem ${imgCount} ảnh & sửa số 💧)</span>
                                    </p>
                                    <p class="text-[11px] text-[#6F4E37] truncate">Email: ${escapeHTML(p.userEmail || 'Không có')}</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center justify-end gap-1.5 shrink-0" onclick="event.stopPropagation()">
                                <button onclick="approveVoteProof('${p.id}')" class="px-2.5 py-1 rounded-lg bg-[#808000] text-white font-bold cursor-pointer">Duyệt</button>
                                <button onclick="deleteVoteProof('${p.id}')" class="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold cursor-pointer">Xóa</button>
                                <button onclick="rejectSubmission('vote_proofs', '${p.id}', 'minh chứng vote')" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold cursor-pointer">Từ chối</button>
                            </div>
                        </div>
                    `;
                }).join('');
            } else if (pendingSec) {
                pendingSec.classList.add('hidden');
            }

            // Bảng Vàng Top 20: Xếp hạng theo TỔNG SỐ CARROT TÍCH LŨY ĐƯỢC từ cả trồng cây lẫn donate (không trừ quà đã đổi)
            const walletNameMap = new Map();
            allWallets.forEach(w => {
                const em = (w.email || '').trim().toLowerCase();
                if (em && w.name) walletNameMap.set(em, w.name);
            });
            voteProofs.forEach(p => {
                const em = (p.userEmail || '').trim().toLowerCase();
                if (em && p.username && !walletNameMap.has(em)) {
                    walletNameMap.set(em, p.username);
                }
            });

            const leaderboardMap = new Map();
            const ensureEntry = (email, fallbackName = '') => {
                const em = (email || '').trim().toLowerCase();
                if (!em) return null;
                if (!leaderboardMap.has(em)) {
                    const resolvedName = walletNameMap.get(em) || fallbackName || em.split('@')[0];
                    leaderboardMap.set(em, {
                        email: em,
                        displayName: resolvedName,
                        totalCarrots: 0
                    });
                } else if (fallbackName && leaderboardMap.get(em).displayName === em.split('@')[0]) {
                    leaderboardMap.get(em).displayName = fallbackName;
                }
                return leaderboardMap.get(em);
            };

            // Tính theo thứ tự thời gian TỪ CŨ -> MỚI để phép trừ Admin không bị kẹp về 0
            [...activityLogs]
                .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0))
                .forEach(log => {
                    if (log.currencyType === 'CARROT') {
                        const amt = Number(log.amount || 0);
                        const isAdminAdjust = String(log.sourceLabel || '').includes('Admin điều chỉnh');
                        if (amt > 0 || (amt < 0 && isAdminAdjust)) {
                            const entry = ensureEntry(log.userEmail);
                            if (entry) entry.totalCarrots = Math.max(0, entry.totalCarrots + amt);
                        }
                    }
                });

            allWallets.forEach(w => {
                const walletCarrots = Number(w.carrotBalance || 0);
                if (walletCarrots > 0 && w.email) {
                    const entry = ensureEntry(w.email, w.name || '');
                    if (entry && walletCarrots > entry.totalCarrots) {
                        entry.totalCarrots = walletCarrots;
                    }
                }
            });

            const top20 = Array.from(leaderboardMap.values())
                .filter(entry => entry.totalCarrots > 0)
                .sort((a, b) => b.totalCarrots - a.totalCarrots)
                .slice(0, 20);

            if (top20.length === 0) {
                listEl.innerHTML = `<div class="text-center py-8 text-xs text-[#808080]">Chưa có dữ liệu thu hoạch Carrot từ trồng cây hoặc donate. Hãy trồng cà rốt hoặc ủng hộ quỹ để lên Bảng Vàng nhé!</div>`;
                return;
            }

            listEl.innerHTML = top20.map((entry, idx) => {
                const rank = idx + 1;
                const rankBadge = rank === 1 ? '🥇 #1'
                    : rank === 2 ? '🥈 #2'
                    : rank === 3 ? '🥉 #3'
                    : `#${rank}`;
                const cardHighlight = rank <= 3
                    ? 'bg-[#FFEDB9] border-2 border-[#FFA239]'
                    : 'bg-[#FFEDB9]/55 border border-[#FFA239]/40';

                return `
                    <div class="px-3.5 py-3 rounded-2xl ${cardHighlight} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <span class="px-2.5 py-1 rounded-xl bg-[#476038] text-white text-xs font-extrabold min-w-[46px] text-center shrink-0">
                                ${rankBadge}
                            </span>
                            <p class="text-xs sm:text-sm font-extrabold text-[#476038] break-words">${escapeHTML(entry.displayName)}</p>
                        </div>
                        ${admin ? `
                        <div class="flex flex-wrap items-center justify-end gap-2 shrink-0">
                            <span class="px-3 py-1 rounded-full bg-white border border-[#FFA239] text-xs font-extrabold text-[#FFA239]">
                                ${entry.totalCarrots.toLocaleString('vi-VN')} 🥕
                            </span>
                            <button type="button"
                                    onclick="editUserCarrotsFromTop20('${escapeHTML(entry.email)}', '${escapeHTML(entry.displayName)}', ${entry.totalCarrots})"
                                    title="Sửa số Carrot của người này"
                                    class="px-2.5 py-1 rounded-lg bg-[#FFA239] hover:bg-[#FFA239]/90 text-white text-[11px] font-bold cursor-pointer transition">
                                Sửa
                            </button>
                            <button type="button"
                                    onclick="removeUserFromTop20('${escapeHTML(entry.email)}', '${escapeHTML(entry.displayName)}')"
                                    title="Xóa người này khỏi Top 20"
                                    class="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer transition">
                                Xóa
                            </button>
                        </div>
                        ` : ''}
                    </div>
                `;
            }).join('');
        }

        // =========================================================================
        // 8. MỤC 4: ĐỔI CARROT LẤY QUÀ (ĐÓNG GÓP + CHỈNH SỬA + LIÊN HỆ BẢO MẬT)
        // =========================================================================
        window.toggleGiftDonorNameField = function () {
            const mode = document.querySelector('input[name="new-gift-donor-mode"]:checked')?.value || 'SHOW';
            const wrap = document.getElementById('new-gift-donor-name-wrap');
            const note = document.getElementById('new-gift-donor-anon-note');
            const isAnon = mode === 'ANON';
            if (wrap) wrap.classList.toggle('hidden', isAnon);
            if (note) note.classList.toggle('hidden', !isAnon);
        };
        window.toggleGiftSubmitModal = function (show, resetForm = true) {
            const modal = document.getElementById('gift-submit-modal');
            if (!modal) return;
            if (show && resetForm) {
                const showRadio = document.querySelector('input[name="new-gift-donor-mode"][value="SHOW"]');
                if (showRadio) showRadio.checked = true;
                const donorNameInput = document.getElementById('new-gift-donor-name');
                if (donorNameInput) donorNameInput.value = isGoogleAccountLoggedIn() ? (currentUser.name || '') : '';
                toggleGiftDonorNameField();
                document.getElementById('edit-gift-id').value = '';
                document.getElementById('gift-modal-title').textContent = 'Đóng Góp Gian Hàng Quà Tặng';
                document.getElementById('gift-modal-submit-btn').textContent = 'Gửi Quà Chờ Duyệt';
                document.getElementById('new-gift-title').value = '';
                document.getElementById('new-gift-cost').value = '5';
                document.getElementById('new-gift-stock').value = '10';
                document.getElementById('new-gift-contact').value = '';
                document.querySelectorAll('input[name="new-gift-shipping-opt"]').forEach(cb => {
                     cb.checked = cb.value === 'Người nhận trả ship';
                });

                document.getElementById('new-gift-desc').value = '';
                document.getElementById('new-gift-note').value = '';
                document.getElementById('new-gift-drive').value = '';
                document.getElementById('new-gift-drive-badge')?.classList.add('hidden');
                selectedGiftImages = [];
                renderGiftMultiImagesPreview();
            }
            modal.classList.toggle('hidden', !show);
        };

        window.openEditGiftModal = function (giftId) {
            const g = giftItems.find(item => item.id === giftId);
            if (!g) return;
            const isCreator = firebaseUser && g.creatorUid && g.creatorUid === firebaseUser.uid;
            if (!isTeamAdmin() && !isCreator) {
                showToast('Bạn không có quyền chỉnh sửa phần quà này!', 'error');
                return;
            }
            const modeValue = g.isAnonymous ? 'ANON' : 'SHOW';
            const modeRadio = document.querySelector(`input[name="new-gift-donor-mode"][value="${modeValue}"]`);
            if (modeRadio) modeRadio.checked = true;
            const donorNameInput = document.getElementById('new-gift-donor-name');
            if (donorNameInput) donorNameInput.value = g.isAnonymous ? '' : (g.donorName || '');
            toggleGiftDonorNameField();
            document.getElementById('edit-gift-id').value = g.id;
            document.getElementById('gift-modal-title').textContent = 'Chỉnh Sửa Thông Tin Quà Tặng';
            document.getElementById('gift-modal-submit-btn').textContent = isTeamAdmin() ? 'Lưu & Đăng Lại' : 'Lưu & Gửi Duyệt Lại';
            document.getElementById('new-gift-title').value = g.title || '';
            document.getElementById('new-gift-cost').value = g.cost || 1;
            document.getElementById('new-gift-stock').value = g.stock || 1;
            document.getElementById('new-gift-contact').value = g.contactInfo || '';
            const savedMethods = Array.isArray(g.shippingMethods) && g.shippingMethods.length > 0
    ? g.shippingMethods
    : String(g.shipping || 'Người nhận trả ship').split(' • ').map(s => s.trim()).filter(Boolean);
document.querySelectorAll('input[name="new-gift-shipping-opt"]').forEach(cb => {
    cb.checked = savedMethods.includes(cb.value);
});
            document.getElementById('new-gift-desc').value = g.desc || '';
            document.getElementById('new-gift-note').value = g.note || '';
            document.getElementById('new-gift-drive').value = g.image || '';
            document.getElementById('new-gift-drive-badge')?.classList.add('hidden');
            selectedGiftImages = Array.isArray(g.images) && g.images.length > 0 ? [...g.images] : (g.image ? [g.image] : []);
            renderGiftMultiImagesPreview();
            toggleGiftSubmitModal(true, false);
        };

        window.submitNewGiftItem = async function (e) {
            e.preventDefault();
            const editId = document.getElementById('edit-gift-id').value.trim();
            const title = document.getElementById('new-gift-title').value.trim();
            const cost = parseInt(document.getElementById('new-gift-cost').value, 10);
            const stock = parseInt(document.getElementById('new-gift-stock').value, 10);
            const contactInfo = document.getElementById('new-gift-contact').value.trim();
            const shippingMethods = Array.from(document.querySelectorAll('input[name="new-gift-shipping-opt"]:checked'))
    .map(cb => cb.value);
if (shippingMethods.length === 0) {
    showToast('Vui lòng chọn ít nhất 1 hình thức vận chuyển / nhận quà!', 'error');
    return;
}
const shipping = shippingMethods.join(' • ');
            const desc = document.getElementById('new-gift-desc').value.trim();
            const note = document.getElementById('new-gift-note').value.trim();
            const donorMode = document.querySelector('input[name="new-gift-donor-mode"]:checked')?.value || 'SHOW';
            const isAnonymous = donorMode === 'ANON';
            const customDonorName = (document.getElementById('new-gift-donor-name')?.value || '').trim();
            const resolvedDonorName = isAnonymous
                ? 'Carrot Ẩn Danh'
                : (customDonorName || (isGoogleAccountLoggedIn() ? currentUser.name : 'Carrot Đóng Góp'));
            const driveImage = document.getElementById('new-gift-drive').value.trim();
if (!title || cost < 1 || stock < 1 || !contactInfo || !desc) return;
if (selectedGiftImages.length === 0 && !driveImage) {
    showToast('Vui lòng chọn ít nhất 1 ảnh quà tặng hoặc dán link Google Drive!', 'error');
    return;
}
const image = selectedGiftImages[0] || driveImage;
const images = selectedGiftImages.length > 0 ? [...selectedGiftImages] : [driveImage];

            const autoApprove = isTeamAdmin();
            try {
                if (editId) {
                    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'gifts', editId), {
                        title,
                        cost,
                        stock,
                        contactInfo,
                        shipping,
                        shippingMethods,
                        desc,
                        note,
                        image,
                        images,
                        status: autoApprove ? 'APPROVED' : 'PENDING',
                        updatedAtMs: Date.now(),
                        isAnonymous,
                        donorName: resolvedDonorName,
                    });
                    toggleGiftSubmitModal(false);
                    showToast(
                        autoApprove
                            ? 'Admin đã cập nhật & đăng lại phần quà!'
                            : 'Đã lưu chỉnh sửa! Phần quà đang chờ Admin duyệt lại.',
                        'success'
                    );
                } else {
                    await addDoc(publicCol('gifts'), {
                        title,
                        cost,
                        stock,
                        contactInfo,
                        shipping,
                        shippingMethods,
                        desc,
                        note,
                        image,
                        images,
                        donorName: isGoogleAccountLoggedIn() ? currentUser.name : 'Carrot Đóng Góp',
                        creatorEmail: isGoogleAccountLoggedIn() ? currentUser.email.trim().toLowerCase() : '',
                        creatorUid: firebaseUser ? firebaseUser.uid : '',
                        status: autoApprove ? 'APPROVED' : 'PENDING',
                        createdAtMs: Date.now()
                    });
                    e.target.reset();
                    document.getElementById('new-gift-drive-badge')?.classList.add('hidden');
                    selectedGiftImages = [];
                renderGiftMultiImagesPreview();
                    toggleGiftSubmitModal(false);

                    showToast(
                        autoApprove
                            ? 'Đã đăng phần quà mới lên Gian hàng!'
                            : 'Đã gửi quà đóng góp! Chờ Team Vote duyệt hiển thị.',
                        'success'
                    );
                }
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi lưu thông tin quà tặng!', 'error');
            }
        };

        window.approveGiftItem = async function (giftId) {
            if (!isTeamAdmin()) return;
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'gifts', giftId), {
                status: 'APPROVED',
                approvedBy: currentUser.email,
                approvedAtMs: Date.now()
            });
            showToast('Đã duyệt phần quà lên Gian hàng!', 'success');
        };

        window.deleteGiftItem = async function (giftId) {
            if (!isTeamAdmin()) return;
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'gifts', giftId));
            showToast('Đã xóa phần quà khỏi Gian hàng.', 'info');
        };

        window.toggleRedeemAddressField = function () {
            const method = document.getElementById('redeem-delivery-method')?.value || '';
            const addressGroup = document.getElementById('redeem-address-group');
            const addressInput = document.getElementById('redeem-receiver-address');
            const isDirectPickup = method.includes('Nhận trực tiếp');
            if (addressGroup) addressGroup.classList.toggle('hidden', isDirectPickup);
            if (addressInput) {
                addressInput.required = !isDirectPickup;
                if (isDirectPickup) addressInput.value = '';
            }
        };

        window.openRedeemModal = function (giftId) {
            if (!isGoogleAccountLoggedIn()) {
                openAuthModal();
                showToast('Bạn cần đăng nhập tài khoản để đổi quà Carrot!', 'info');
                return;
            }
            const g = giftItems.find(item => item.id === giftId);
            if (!g) return;
            if (Number(g.stock || 0) <= 0) {
                showToast('Phần quà này đã hết suất!', 'error');
                return;
            }
            if (userCarrotBalance < Number(g.cost || 0)) {
                showToast(`Bạn cần ${g.cost} Carrot nhưng ví hiện có ${userCarrotBalance} Carrot. Hãy tưới thêm cà rốt nhé!`, 'error');
                return;
            }
            selectedGiftForRedeem = g;
            const summary = document.getElementById('redeem-gift-summary');
            if (summary) {
                summary.innerHTML = `
                    <p class="font-extrabold text-[#476038]">🎁 Quà chọn đổi: ${escapeHTML(g.title)}</p>
                    <p class="text-[#6F4E37]">Chi phí quy đổi: <strong class="text-[#FFA239]">${g.cost} 🥕</strong> • Hình thức ship: <strong>${escapeHTML(g.shipping || 'Người nhận trả ship')}</strong></p>
                `;
            }
                        const methodSelect = document.getElementById('redeem-delivery-method');
            if (methodSelect) {
                const iconMap = {
                    'Người nhận trả ship': '📦',
                    'Người gửi trả ship': '🚚',
                    'Nhận trực tiếp tại show/sự kiện của Jun': '🎤',
                    'Nhận trực tiếp tại Traffee': '☕'
                };
                const availableMethods = Array.isArray(g.shippingMethods) && g.shippingMethods.length > 0
                    ? g.shippingMethods
                    : String(g.shipping || 'Người nhận trả ship').split(' • ').map(s => s.trim()).filter(Boolean);

                methodSelect.innerHTML = availableMethods.map(m => {
                    const icon = iconMap[m] || '📦';
                    const label = m === 'Người gửi trả ship' ? 'Người gửi trả ship (Freeship)' : m;
                    return `<option value="${escapeHTML(m)}">${icon} ${escapeHTML(label)}</option>`;
                }).join('');
            }

            document.getElementById('redeem-modal')?.classList.remove('hidden');
            toggleRedeemAddressField();
        };

        window.closeRedeemModal = function () {
            document.getElementById('redeem-modal')?.classList.add('hidden');
            selectedGiftForRedeem = null;
        };

        window.confirmRedeemGift = async function (e) {
            e.preventDefault();
            if (!selectedGiftForRedeem || !isGoogleAccountLoggedIn()) return;

            const receiverName = document.getElementById('redeem-receiver-name').value.trim();
            const receiverContact = document.getElementById('redeem-receiver-contact').value.trim();
            const deliveryMethod = document.getElementById('redeem-delivery-method')?.value || 'Người nhận trả ship';
            const isDirectPickup = deliveryMethod.includes('Nhận trực tiếp');
            const receiverAddress = isDirectPickup ? '' : document.getElementById('redeem-receiver-address').value.trim();

            if (!receiverName || !receiverContact || (!isDirectPickup && !receiverAddress)) return;

            const cost = Number(selectedGiftForRedeem.cost || 0);
            if (userCarrotBalance < cost) {
                showToast('Số dư Carrot trong ví không đủ!', 'error');
                return;
            }

            try {
                await addDoc(publicCol('redemptions'), {
                    giftId: selectedGiftForRedeem.id,
                    giftTitle: selectedGiftForRedeem.title,
                    giftCreatorEmail: (selectedGiftForRedeem.creatorEmail || '').trim().toLowerCase(),
                    giftCreatorUid: selectedGiftForRedeem.creatorUid || '',
                    cost,
                    userEmail: currentUser.email.trim().toLowerCase(),
                    receiverName,
                    receiverContact,
                    deliveryMethod,
                    receiverAddress,
                    createdAtMs: Date.now()
                });

                sendToGoogleSheet({
                    type: 'REDEEM',
                    userEmail: currentUser.email,
                    giftTitle: selectedGiftForRedeem.title,
                    cost,
                    receiverName,
                    receiverContact,
                    deliveryMethod,
                    receiverAddress
                });

                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'gifts', selectedGiftForRedeem.id), {
                    stock: increment(-1)
                });

                await adjustUserWalletBalanceByEmail(currentUser.email, -cost, currentUser.name);

                e.target.reset();
                closeRedeemModal();
                showToast('Đổi quà thành công! Team Vote sẽ liên hệ gửi quà cho bạn sớm nhất.', 'success');
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi xử lý đổi quà!', 'error');
            }
        };

        function parseVNDateEndOfDay(dateStr) {
            if (!dateStr) return null;
            const m = String(dateStr).trim().match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
            if (!m) return null;
            const day = parseInt(m[1], 10);
            const month = parseInt(m[2], 10) - 1;
            const year = parseInt(m[3], 10);
            return new Date(year, month, day, 23, 59, 59, 999).getTime();
        }

        function getPostHiddenStatus(p) {
            if (p.completed) return 'COMPLETED';
            if (p.showProgress && Number(p.progressCurrent || 0) >= Math.max(1, Number(p.progressTarget || 1))) {
                return 'COMPLETED';
            }
            const endMs = parseVNDateEndOfDay(p.endTime);
            if (endMs && Date.now() > endMs) {
                return 'EXPIRED';
            }
            return null;
        }
        
        function renderGiftGallery() {
            const grid = document.getElementById('gift-gallery-grid');
            const pendingSec = document.getElementById('pending-gifts-section');
            const pendingList = document.getElementById('pending-gifts-list');
            if (!grid) return;

            const approved = giftItems.filter(g => g.status === 'APPROVED');
            const pending = giftItems.filter(g => g.status !== 'APPROVED' && g.status !== 'REJECTED');
            const admin = isTeamAdmin();
            const myPending = !admin && firebaseUser
                ? pending.filter(g => g.creatorUid && g.creatorUid === firebaseUser.uid)
                : [];

            const activeApproved = approved.filter(g => Number(g.stock || 0) > 0);
            const hiddenGiftsAll = approved.filter(g => Number(g.stock || 0) <= 0);
            const displayList = [...activeApproved, ...myPending];

            if (displayList.length === 0) {
                grid.innerHTML = `<div class="sm:col-span-2 lg:col-span-3 text-center py-10 text-xs sm:text-sm text-[#808080] bg-[#FFFDF7] rounded-3xl border border-dashed border-[#FFA239]/60">Gian hàng hiện chưa có phần quà nào được mở đổi.</div>`;
            } else {
                grid.innerHTML = displayList.map(g => {
                    const imgSrc = formatImageOrLink(g.image) || 'https://placehold.co/600x400/FFA239/FFFFFF?text=Qua+Carrot';
                    const outOfStock = Number(g.stock || 0) <= 0;
                    const isPendingItem = g.status !== 'APPROVED';
                    const canEdit = admin || (firebaseUser && g.creatorUid && g.creatorUid === firebaseUser.uid);
                    const shippingLabel = g.shipping || 'Người nhận trả ship';
                    
                    const shippingColor = shippingLabel.includes('gửi')
                        ? 'bg-[#808000] text-white'
                        : 'bg-[#FFEDB9] text-[#476038] border border-[#FFA239]';

                    return `
                        <div onclick="openItemDetailModal('GIFT', '${g.id}')" class="glass-card rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer hover:shadow-xl transition ${isPendingItem ? 'border-2 border-dashed border-[#476038]' : ''}">
                            <div>
                                <div class="relative aspect-[4/3] bg-[#FFEDB9] overflow-hidden">
                                    <img src="${escapeHTML(imgSrc)}"
                                         onerror="this.src='https://placehold.co/600x400/FFA239/FFFFFF?text=Qua+Tang+Jun+Pham'"
                                         alt="${escapeHTML(g.title)}"
                                         class="w-full h-full object-cover">
                                    <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#476038] text-white text-xs font-bold shadow">
                                        ${g.cost} 🥕
                                    </span>
                                    <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#FFFDF7]/95 text-[#476038] text-[11px] font-bold shadow">
                                        Còn ${g.stock} suất
                                    </span>
                                </div>
                                <div class="p-5 space-y-2.5">
                                    <div class="flex flex-wrap items-center gap-1.5">
                                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF0BE] text-[#476038] border border-[#FFA239]/70">
                                            ${g.isAnonymous || g.donorName === 'Carrot Ẩn Danh'
                                                ? '🎁 Quà của Carrot Ẩn Danh'
                                                : `🎁 Quà của Carrot: ${escapeHTML(g.donorName || 'Carrot Đóng Góp')}`}
                                        </span>
                                        ${(Array.isArray(g.shippingMethods) && g.shippingMethods.length > 0
    ? g.shippingMethods
    : String(shippingLabel).split(' • ').map(s => s.trim()).filter(Boolean)
).map(m => `
    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${m.includes('gửi') ? 'bg-[#808000] text-white' : 'bg-[#FFEDB9] text-[#476038] border border-[#FFA239]'}">
        🚚 ${escapeHTML(m)}
    </span>
`).join('')}                                       
                                        ${isPendingItem ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#476038] text-white">⏳ Chờ Admin duyệt</span>` : ''}
                                    </div>
                                    <h3 class="text-base font-extrabold text-[#476038] leading-snug">${escapeHTML(g.title)}</h3>
                                    <p class="text-xs text-[#6F4E37] leading-relaxed line-clamp-2">${escapeHTML(g.desc)}</p>
                                    ${g.note ? `
                                        <div class="p-2.5 rounded-xl bg-[#FFEDB9] border border-[#FFA239]/55 text-[11px] text-[#6F4E37]">
                                            <strong class="text-[#476038]">📌 Ghi chú:</strong> ${escapeHTML(g.note)}
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                            <div class="px-5 pb-5 pt-1 flex items-center gap-1.5" onclick="event.stopPropagation()">
                                ${isPendingItem ? `
                                    <span class="flex-grow py-2.5 px-3 rounded-xl bg-[#FFEDB9] text-[#476038] text-center font-bold text-xs border border-[#FFA239]">Đang chờ duyệt</span>
                                ` : `
                                    <button onclick="openRedeemModal('${g.id}')" ${outOfStock ? 'disabled' : ''}
                                            class="flex-grow py-2.5 px-3 rounded-xl font-bold text-xs shadow transition cursor-pointer ${outOfStock ? 'bg-[#808080]/30 text-[#808080] cursor-not-allowed' : 'carrot-btn-gradient text-white hover:brightness-105'}">
                                        ${outOfStock ? 'Đã Hết Quà' : `Đổi Ngay (${g.cost} 🥕)`}
                                    </button>
                                `}
                                ${canEdit ? `
                                    <button onclick="openEditGiftModal('${g.id}')" title="Chỉnh sửa phần quà"
                                            class="px-2.5 py-2.5 rounded-xl bg-[#476038] hover:bg-[#476038]/90 text-white text-xs font-bold cursor-pointer shrink-0">
                                        Sửa
                                    </button>
                                ` : ''}
                                ${admin ? `
                                    <button onclick="deleteGiftItem('${g.id}')" title="Xóa phần quà này"
                                            class="px-2.5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer shrink-0">
                                        Xóa
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('');
            }

            if (admin && pending.length > 0 && pendingSec && pendingList) {
                pendingSec.classList.remove('hidden');
                pendingList.innerHTML = pending.map(g => `
                    <div onclick="openAdminReviewModal('GIFT', '${g.id}')" class="p-3.5 rounded-2xl bg-white hover:bg-[#FFEDB9]/60 border border-[#476038]/30 flex items-center justify-between gap-3 text-xs cursor-pointer transition">
                        <div class="flex items-start gap-2.5 min-w-0">
                            <input type="checkbox" data-batch-type="GIFT" value="${g.id}" onclick="event.stopPropagation()" class="mt-1 accent-[#476038] cursor-pointer shrink-0">
                            <div class="space-y-1 min-w-0">
                                <p class="font-bold text-[#476038]">🎁 ${escapeHTML(g.title)} (${g.cost} 🥕 • ${g.stock} suất) <span class="text-[10px] text-[#FFA239] underline ml-1">(Xem chi tiết & ảnh)</span></p>
                                <p class="text-[#6F4E37] truncate">${escapeHTML(g.shipping || '')} • Liên hệ: <strong>${escapeHTML(g.contactInfo || 'Chưa nhập')}</strong></p>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button onclick="approveGiftItem('${g.id}')" class="px-3 py-1.5 rounded-xl bg-[#808000] text-white font-bold cursor-pointer">Duyệt</button>
                            <button onclick="openEditGiftModal('${g.id}')" class="px-2.5 py-1.5 rounded-xl bg-[#476038] text-white font-bold cursor-pointer">Sửa</button>
                            <button onclick="deleteGiftItem('${g.id}')" class="px-2.5 py-1.5 rounded-xl bg-red-600 text-white font-bold cursor-pointer">Xóa</button>
                            <button onclick="rejectSubmission('gifts', '${g.id}', 'phần quà đóng góp')" class="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white font-bold cursor-pointer">Từ chối</button>
                        </div>
                    </div>
                `).join('');
            } else if (pendingSec) {
                pendingSec.classList.add('hidden');
            }
                        const hiddenSec = document.getElementById('hidden-gifts-section');
            const hiddenGrid = document.getElementById('hidden-gifts-grid');
            const hiddenTitle = document.getElementById('hidden-gifts-title');
            if (hiddenSec && hiddenGrid) {
                const myEmailLower = (currentUser?.email || '').trim().toLowerCase();
                const visibleHiddenGifts = admin
                    ? hiddenGiftsAll
                    : isGoogleAccountLoggedIn()
                    ? hiddenGiftsAll.filter(g =>
                        (g.creatorEmail && g.creatorEmail === myEmailLower) ||
                        (firebaseUser && g.creatorUid && g.creatorUid === firebaseUser.uid)
                    )
                    : [];

                if (visibleHiddenGifts.length > 0) {
                    hiddenSec.classList.remove('hidden');
                    if (hiddenTitle) {
                        hiddenTitle.textContent = admin
                            ? `🗂️ Đã ẩn — Quà Hết Hàng (${visibleHiddenGifts.length})`
                            : `📦 Quà Đã Hết Hàng Của Bạn (${visibleHiddenGifts.length})`;
                    }
                    hiddenGrid.innerHTML = visibleHiddenGifts.map(g => {
                        const imgSrc = formatImageOrLink(g.image) || 'https://placehold.co/600x400/9CA3AF/FFFFFF?text=Het+Hang';
                        return `
                            <div class="rounded-3xl bg-gray-200/85 border border-gray-400/60 overflow-hidden flex flex-col justify-between opacity-90">
                                <div>
                                    <div class="relative aspect-[4/3] bg-gray-300 overflow-hidden">
                                        <img src="${escapeHTML(imgSrc)}"
                                             onerror="this.src='https://placehold.co/600x400/9CA3AF/FFFFFF?text=Het+Hang'"
                                             alt="${escapeHTML(g.title)}"
                                             class="w-full h-full object-cover grayscale">
                                        <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-gray-700 text-white text-[11px] font-bold shadow">
                                            ✅ Đã hoàn thành
                                        </span>
                                        <span class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white text-gray-700 text-[11px] font-bold shadow">
                                            Còn 0 suất
                                        </span>
                                    </div>
                                    <div class="p-4 space-y-1.5">
                                        <h4 class="text-sm font-extrabold text-gray-700 leading-snug">${escapeHTML(g.title)}</h4>
                                        <p class="text-[11px] text-gray-600 line-clamp-2">${escapeHTML(g.desc)}</p>
                                    </div>
                                </div>
                                <div class="px-4 pb-4 pt-1 flex items-center gap-1.5">
                                    <button type="button" onclick="openEditGiftModal('${g.id}')"
                                            class="flex-grow py-2 px-3 rounded-xl bg-gray-700 hover:bg-gray-800 text-white text-xs font-bold cursor-pointer">
                                        🔄 Gia hạn / Tăng suất quà
                                    </button>
                                    ${admin ? `
                                        <button type="button" onclick="deleteGiftItem('${g.id}')"
                                                class="px-2.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">
                                            Xóa
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        `;
                    }).join('');
                } else {
                    hiddenSec.classList.add('hidden');
                }
            }
        }

        // =========================================================================
        // 9. MỤC 5: BẢNG TIN CARROT (CHỈNH SỬA + CHI TIẾT + ADMIN DUYỆT)
        // =========================================================================
        window.toggleProgressInputs = function () {
            const checked = document.getElementById('post-show-progress')?.checked;
            const box = document.getElementById('post-progress-fields');
            if (box) box.classList.toggle('hidden', !checked);
        };

        window.filterPosts = function (type) {
            currentPostFilter = type;
            document.querySelectorAll('.post-filter-btn').forEach(btn => {
                btn.classList.toggle('tab-active', btn.dataset.filter === type);
            });
            renderCommunityPosts();
        };

        window.togglePostModal = function (show, resetForm = true) {
            const modal = document.getElementById('post-modal');
            if (!modal) return;
            if (show && resetForm) {
                document.getElementById('edit-post-id').value = '';
                document.getElementById('post-modal-title').textContent = 'Đăng Hoạt Động Mới Lên Bảng Tin';
                document.getElementById('post-modal-submit-btn').textContent = 'Đăng Lên Bảng Tin';
                document.getElementById('post-type').value = 'BOARD';
                document.getElementById('post-author').value = '';
                document.getElementById('post-title').value = '';
                document.getElementById('post-start-time').value = '';
                document.getElementById('post-end-time').value = '';
                document.getElementById('post-show-progress').checked = false;
                document.getElementById('post-progress-current').value = '0';
                document.getElementById('post-progress-target').value = '100';
                document.getElementById('post-progress-unit').value = 'vote';
                document.getElementById('post-desc').value = '';
                document.getElementById('post-link').value = '';
                document.getElementById('post-image').value = '';
                selectedPostImages = [];
                renderPostMultiImagesPreview();
                document.getElementById('post-image-badge')?.classList.add('hidden');
                toggleProgressInputs();
            }
            modal.classList.toggle('hidden', !show);
        };

        window.openEditPostModal = function (postId) {
            const p = communityPosts.find(item => item.id === postId);
            if (!p) return;
            const isCreator = firebaseUser && p.creatorUid && p.creatorUid === firebaseUser.uid;
            if (!isTeamAdmin() && !isCreator) {
                showToast('Bạn không có quyền chỉnh sửa bài đăng này!', 'error');
                return;
            }
            document.getElementById('edit-post-id').value = p.id;
            document.getElementById('post-modal-title').textContent = 'Chỉnh Sửa Project / Giveaway';
            document.getElementById('post-modal-submit-btn').textContent = isTeamAdmin() ? 'Lưu & Đăng Lại' : 'Lưu & Gửi Duyệt Lại';
            document.getElementById('post-type').value = 'BOARD';
            document.getElementById('post-author').value = p.author || '';
            document.getElementById('post-title').value = p.title || '';
            document.getElementById('post-start-time').value = p.startTime || '';
            document.getElementById('post-end-time').value = p.endTime || '';
            document.getElementById('post-show-progress').checked = Boolean(p.showProgress);
            document.getElementById('post-progress-current').value = p.progressCurrent ?? 0;
            document.getElementById('post-progress-target').value = p.progressTarget ?? 100;
            document.getElementById('post-progress-unit').value = p.progressUnit || 'vote';
            document.getElementById('post-desc').value = p.desc || '';
            document.getElementById('post-link').value = p.link || '';
            document.getElementById('post-image').value = p.image || '';
            selectedPostImages = Array.isArray(p.images) && p.images.length > 0 ? [...p.images] : (p.image ? [p.image] : []);
            renderPostMultiImagesPreview();
            document.getElementById('post-image-badge')?.classList.add('hidden');
            toggleProgressInputs();
            togglePostModal(true, false);
        };

        window.submitCommunityPost = async function (e) {
            e.preventDefault();
            const editId = document.getElementById('edit-post-id').value.trim();
            const type = document.getElementById('post-type').value;
            const author = document.getElementById('post-author').value.trim();
            const title = document.getElementById('post-title').value.trim();
            const startTime = document.getElementById('post-start-time').value.trim();
            const endTime = document.getElementById('post-end-time').value.trim();
            const showProgress = document.getElementById('post-show-progress').checked;
            const progressCurrent = parseInt(document.getElementById('post-progress-current').value || '0', 10);
            const progressTarget = parseInt(document.getElementById('post-progress-target').value || '100', 10);
            const progressUnit = document.getElementById('post-progress-unit').value.trim() || 'vote';
            const desc = document.getElementById('post-desc').value.trim();
            const link = document.getElementById('post-link').value.trim();
            const driveImage = document.getElementById('post-image').value.trim();
            const image = selectedPostImages[0] || driveImage;
            const images = selectedPostImages.length > 0 ? [...selectedPostImages] : (driveImage ? [driveImage] : []);

            if (!author || !title || !startTime || !endTime || !desc) return;

            const autoApprove = isTeamAdmin();
            try {
                if (editId) {
                    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'posts', editId), {
                        type,
                        author,
                        title,
                        startTime,
                        endTime,
                        showProgress,
                        progressCurrent,
                        progressTarget: Math.max(1, progressTarget),
                        progressUnit,
                        desc,
                        link,
                        image,
                        images,
                        status: autoApprove ? 'APPROVED' : 'PENDING',
                        updatedAtMs: Date.now()
                    });
                    togglePostModal(false);
                    showToast(
                        autoApprove
                            ? 'Admin đã cập nhật & đăng lại bài viết!'
                            : 'Đã lưu chỉnh sửa! Bài viết đang chờ Admin duyệt lại.',
                        'success'
                    );
                } else {
                    await addDoc(publicCol('posts'), {
                        type,
                        author,
                        title,
                        startTime,
                        endTime,
                        showProgress,
                        progressCurrent,
                        progressTarget: Math.max(1, progressTarget),
                        progressUnit,
                        desc,
                        link,
                        image,
                        images,
                        creatorEmail: isGoogleAccountLoggedIn() ? currentUser.email.trim().toLowerCase() : '',
                        creatorUid: firebaseUser ? firebaseUser.uid : '',
                        completed: false,
                        status: autoApprove ? 'APPROVED' : 'PENDING',
                        createdAtMs: Date.now()
                    });
                    e.target.reset();
                    toggleProgressInputs();
                    document.getElementById('post-image-badge')?.classList.add('hidden');
                    togglePostModal(false);

                    showToast(
                        autoApprove
                            ? 'Đã đăng hoạt động mới lên Bảng Tin Carrot!'
                            : 'Đã gửi bài đăng! Chờ Team Vote duyệt hiển thị công khai.',
                        'success'
                    );
                }
                    selectedPostImages = [];
                    renderPostMultiImagesPreview();
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi lưu Project / Giveaway!', 'error');
            }
        };

        window.approveCommunityPost = async function (postId) {
            if (!isTeamAdmin()) return;
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'posts', postId), {
                status: 'APPROVED',
                approvedBy: currentUser.email,
                approvedAtMs: Date.now()
            });
            showToast('Đã duyệt đăng công khai lên Bảng Tin!', 'success');
        };

        window.togglePostCompleted = async function (postId, currentCompleted) {
            if (!isTeamAdmin()) return;
            await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'posts', postId), {
                completed: !currentCompleted
            });
            showToast(!currentCompleted ? 'Đã đánh dấu hoàn thành & chuyển xuống dưới!' : 'Đã mở lại hoạt động!', 'info');
        };

        window.deleteCommunityPost = async function (postId) {
            if (!isTeamAdmin()) return;
            await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'posts', postId));
            showToast('Đã xóa bài đăng khỏi Bảng Tin.', 'info');
        };
        
        let currentBoardSort = 'NEWEST'; // 'NEWEST' | 'OLDEST' | 'EXPIRING' | 'AZ' | 'ZA'

        window.setBoardSort = function (sortKey) {
            currentBoardSort = sortKey;
            document.querySelectorAll('.board-sort-btn').forEach(btn => {
                btn.classList.toggle('tab-active', btn.dataset.sort === sortKey);
            });
            renderCommunityPosts();
        };

        function renderCommunityPosts() {
            const grid = document.getElementById('community-posts-grid');
            const pendingSec = document.getElementById('pending-posts-section');
            const pendingList = document.getElementById('pending-posts-list');
            if (!grid) return;

            const admin = isTeamAdmin();
            const approved = communityPosts.filter(p => p.status === 'APPROVED');
            const pending = communityPosts.filter(p => p.status !== 'APPROVED' && p.status !== 'REJECTED');
            const myPending = !admin && firebaseUser
                ? pending.filter(p => p.creatorUid && p.creatorUid === firebaseUser.uid)
                : [];

            const activeApprovedPosts = approved.filter(p => !getPostHiddenStatus(p));
            const hiddenPostsAll = approved.filter(p => Boolean(getPostHiddenStatus(p)));
            let displayPosts = [...activeApprovedPosts, ...myPending];

            displayPosts.sort((a, b) => {
                const aDone = a.completed ? 1 : 0;
                const bDone = b.completed ? 1 : 0;
                if (aDone !== bDone) return aDone - bDone;

                if (currentBoardSort === 'OLDEST') {
                    return (a.createdAtMs || 0) - (b.createdAtMs || 0);
                }
                if (currentBoardSort === 'EXPIRING') {
                    const aEnd = parseVNDateEndOfDay(a.endTime) || Number.MAX_SAFE_INTEGER;
                    const bEnd = parseVNDateEndOfDay(b.endTime) || Number.MAX_SAFE_INTEGER;
                    if (aEnd !== bEnd) return aEnd - bEnd;
                    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
                }
                if (currentBoardSort === 'AZ') {
                    return String(a.title || '').localeCompare(String(b.title || ''), 'vi');
                }
                if (currentBoardSort === 'ZA') {
                    return String(b.title || '').localeCompare(String(a.title || ''), 'vi');
                }
                // Mặc định: NEWEST (Mới nhất)
                return (b.createdAtMs || 0) - (a.createdAtMs || 0);
            });

            if (displayPosts.length === 0) {
                grid.innerHTML = `<div class="md:col-span-2 text-center py-10 text-xs sm:text-sm text-[#808080] bg-[#FFFDF7] rounded-3xl border border-dashed border-[#FFA239]/60">Chưa có Project / Giveaway nào được hiển thị trong mục này.</div>`;
            } else {
                grid.innerHTML = displayPosts.map(p => {
                    const isDone = Boolean(p.completed);
                    const isPendingItem = p.status !== 'APPROVED';
                    const canEdit = admin || (firebaseUser && p.creatorUid && p.creatorUid === firebaseUser.uid);
                    const typeLabels = {
    GIVEAWAY: '📢 Bảng tin Carrot',
    PROJECT: '📢 Bảng tin Carrot',
    DONATE: '📢 Bảng tin Carrot',
    BOARD: '📢 Bảng tin Carrot'
};
                    const imgSrc = formatImageOrLink(p.image);
                    const pct = p.showProgress
                        ? Math.min(100, Math.round((Number(p.progressCurrent || 0) / Math.max(1, Number(p.progressTarget || 1))) * 100))
                        : 0;

                    return `
                        <article onclick="openItemDetailModal('POST', '${p.id}')" class="glass-card rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer hover:shadow-xl transition ${isDone ? 'opacity-75 border-[#808080]/40 bg-[#F8F8F8]' : ''} ${isPendingItem ? 'border-2 border-dashed border-[#476038]' : ''}">
                            <div>
                                ${imgSrc ? `
                                    <div class="aspect-[16/9] bg-[#FFEDB9] overflow-hidden border-b border-[#808080]/20">
                                        <img src="${escapeHTML(imgSrc)}"
                                             onerror="this.style.display='none'"
                                             alt="${escapeHTML(p.title)}"
                                             class="w-full h-full object-cover ${isDone ? 'grayscale' : ''}">
                                    </div>
                                ` : ''}
                                <div class="p-5 space-y-3">
                                    <div class="flex flex-wrap items-center justify-between gap-2">
                                        <span class="px-3 py-1 rounded-full text-[11px] font-bold ${isDone ? 'bg-[#808080] text-white' : 'bg-[#FFEDB9] text-[#476038] border border-[#FFA239]'}">
                                            ${typeLabels[p.type] || '✨ Hoạt động'}
                                        </span>
                                        <div class="flex items-center gap-1.5">
                                            ${isPendingItem ? `<span class="px-2.5 py-0.5 rounded-full bg-[#476038] text-white text-[11px] font-bold">⏳ Chờ duyệt</span>` : ''}
                                            ${isDone
                                                ? `<span class="px-2.5 py-0.5 rounded-full bg-[#808000] text-white text-[11px] font-bold">✅ Đã hoàn thành</span>`
                                                : `<span class="px-2.5 py-0.5 rounded-full bg-[#FFA239] text-white text-[11px] font-bold">🔥 Đang diễn ra</span>`
                                            }
                                        </div>
                                    </div>

                                    <h3 class="text-base sm:text-lg font-extrabold text-[#476038] leading-snug">${escapeHTML(p.title)}</h3>

                                    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-[#6F4E37]">
                                        <span>👤 Tổ chức: <strong class="text-[#476038]">${escapeHTML(p.author)}</strong></span>
                                        ${(p.startTime || p.endTime) ? `<span>🗓️ ${escapeHTML(p.startTime || '')} → ${escapeHTML(p.endTime || '')}</span>` : ''}
                                    </div>

                                    ${p.showProgress ? `
                                        <div class="p-3 rounded-2xl bg-[#FFEDB9] border border-[#FFA239]/55 space-y-1.5">
                                            <div class="flex items-center justify-between text-xs font-bold">
                                                <span class="text-[#476038]">Tiến độ mục tiêu:</span>
                                                <span class="text-[#FFA239]">${p.progressCurrent} / ${p.progressTarget} ${escapeHTML(p.progressUnit || '')} (${pct}%)</span>
                                            </div>
                                            <div class="w-full h-2.5 rounded-full bg-[#FFFDF7] overflow-hidden border border-[#FFA239]/40">
                                                <div class="h-full carrot-btn-gradient transition-all duration-500" style="width: ${pct}%"></div>
                                            </div>
                                        </div>
                                    ` : ''}

                                    <p class="text-xs sm:text-sm text-[#6F4E37] leading-relaxed line-clamp-3 whitespace-pre-line">${escapeHTML(p.desc)}</p>
                                </div>
                            </div>

                            <div class="px-5 pb-5 pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#808080]/20" onclick="event.stopPropagation()">
                                ${p.link ? `
                                    <a href="${escapeHTML(p.link)}" target="_blank" rel="noopener noreferrer"
                                       class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl carrot-btn-gradient text-white text-xs font-bold shadow hover:brightness-105 transition">
                                        <span>Xem Bài Gốc</span>
                                        <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                                    </a>
                                ` : `<button onclick="openItemDetailModal('POST', '${p.id}')" class="text-xs font-bold text-[#476038] underline cursor-pointer">Xem chi tiết</button>`}

                                <div class="flex items-center gap-1.5 ml-auto">
                                    ${canEdit ? `
                                        <button onclick="openEditPostModal('${p.id}')"
                                                class="px-3 py-2 rounded-xl bg-[#476038] hover:bg-[#476038]/90 text-white text-xs font-bold cursor-pointer">
                                            Chỉnh sửa
                                        </button>
                                    ` : ''}
                                    ${admin ? `
                                        <button onclick="togglePostCompleted('${p.id}', ${isDone})"
                                                class="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${isDone ? 'bg-[#6F4E37] text-white' : 'bg-[#808000] text-white'}">
                                            ${isDone ? 'Mở lại' : 'Hoàn thành'}
                                        </button>
                                        <button onclick="deleteCommunityPost('${p.id}')"
                                                class="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">
                                            Xóa
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        </article>
                    `;
                }).join('');
            }

            if (admin && pending.length > 0 && pendingSec && pendingList) {
                pendingSec.classList.remove('hidden');
                pendingList.innerHTML = pending.map(p => `
                    <div onclick="openAdminReviewModal('POST', '${p.id}')" class="p-3.5 rounded-2xl bg-white hover:bg-[#FFEDB9]/60 border border-[#476038]/30 flex items-center justify-between gap-3 text-xs cursor-pointer transition">
                        <div class="flex items-start gap-2.5 min-w-0">
                            <input type="checkbox" data-batch-type="POST" value="${p.id}" onclick="event.stopPropagation()" class="mt-1 accent-[#476038] cursor-pointer shrink-0">
                            <div class="space-y-1 min-w-0">
                                <p class="font-bold text-[#476038]">${escapeHTML(p.title)} <span class="text-[10px] text-[#FFA239] underline ml-1">(Xem chi tiết & ảnh)</span></p>
                                <p class="text-[#6F4E37] truncate">Tổ chức: ${escapeHTML(p.author)} • ${escapeHTML(p.startTime || '')} → ${escapeHTML(p.endTime || '')}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button onclick="approveCommunityPost('${p.id}')" class="px-3 py-1.5 rounded-xl bg-[#808000] text-white font-bold cursor-pointer">Duyệt</button>
                            <button onclick="openEditPostModal('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-[#476038] text-white font-bold cursor-pointer">Sửa</button>
                            <button onclick="deleteCommunityPost('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-red-600 text-white font-bold cursor-pointer">Xóa</button>
                            <button onclick="rejectSubmission('posts', '${p.id}', 'bài đăng Bảng tin')" class="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white font-bold cursor-pointer">Từ chối</button>
                        </div>
                    </div>
                `).join('');
            } else if (pendingSec) {
                pendingSec.classList.add('hidden');
            }
                        const hiddenPostSec = document.getElementById('hidden-posts-section');
            const hiddenPostGrid = document.getElementById('hidden-posts-grid');
            if (hiddenPostSec && hiddenPostGrid) {
                if (admin && hiddenPostsAll.length > 0) {
                    hiddenPostSec.classList.remove('hidden');
                    hiddenPostGrid.innerHTML = hiddenPostsAll.map(p => {
                        const statusKey = getPostHiddenStatus(p);
                        const isCompleted = statusKey === 'COMPLETED';
                        const badgeHTML = isCompleted
                            ? `<span class="px-2.5 py-0.5 rounded-full bg-gray-700 text-white text-[11px] font-bold">✅ Đã hoàn thành</span>`
                            : `<span class="px-2.5 py-0.5 rounded-full bg-amber-700 text-white text-[11px] font-bold">⏰ Hết hạn</span>`;
                        const imgSrc = formatImageOrLink(p.image);
                        return `
                            <article class="rounded-3xl bg-gray-200/85 border border-gray-400/60 overflow-hidden flex flex-col justify-between opacity-90">
                                <div>
                                    ${imgSrc ? `
                                        <div class="aspect-[16/9] bg-gray-300 overflow-hidden">
                                            <img src="${escapeHTML(imgSrc)}" onerror="this.style.display='none'" alt="${escapeHTML(p.title)}" class="w-full h-full object-cover grayscale">
                                        </div>
                                    ` : ''}
                                    <div class="p-4 space-y-2">
                                        <div class="flex flex-wrap items-center justify-between gap-2">
                                            <span class="px-2.5 py-0.5 rounded-full bg-gray-300 text-gray-700 text-[10px] font-bold">📢 Đã ẩn</span>
                                            ${badgeHTML}
                                        </div>
                                        <h4 class="text-sm sm:text-base font-extrabold text-gray-700 leading-snug">${escapeHTML(p.title)}</h4>
                                        <p class="text-[11px] font-bold text-gray-600">👤 ${escapeHTML(p.author)} • 🗓️ ${escapeHTML(p.startTime || '')} → ${escapeHTML(p.endTime || '')}</p>
                                        <p class="text-xs text-gray-600 line-clamp-2">${escapeHTML(p.desc)}</p>
                                    </div>
                                </div>
                                <div class="px-4 pb-4 pt-2 flex flex-wrap items-center justify-end gap-1.5 border-t border-gray-300">
                                    <button type="button" onclick="openEditPostModal('${p.id}')"
                                            class="px-3.5 py-2 rounded-xl bg-gray-700 hover:bg-gray-800 text-white text-xs font-bold cursor-pointer">
                                        🔄 Gia hạn
                                    </button>
                                    <button type="button" onclick="togglePostCompleted('${p.id}', ${Boolean(p.completed)})"
                                            class="px-3 py-2 rounded-xl bg-gray-500 hover:bg-gray-600 text-white text-xs font-bold cursor-pointer">
                                        ${p.completed ? 'Mở lại' : 'Hoàn thành'}
                                    </button>
                                    <button type="button" onclick="deleteCommunityPost('${p.id}')"
                                            class="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">
                                        Xóa
                                    </button>
                                </div>
                            </article>
                        `;
                    }).join('');
                } else {
                    hiddenPostSec.classList.add('hidden');
                }
            }
            lucide.createIcons();
        }

        // =========================================================================
        // 10. CHẾ ĐỘ DUYỆT NHIỀU & XÓA NHIỀU CÙNG LÚC CHO ADMIN
        // =========================================================================
        window.toggleSelectAllBatch = function (batchType, checked) {
            document.querySelectorAll(`input[type="checkbox"][data-batch-type="${batchType}"]`).forEach(cb => {
                cb.checked = checked;
            });
        };

        window.batchApproveItems = async function (batchType) {
            if (!isTeamAdmin()) return;
            const checkedBoxes = Array.from(document.querySelectorAll(`input[type="checkbox"][data-batch-type="${batchType}"]:checked`));
            if (checkedBoxes.length === 0) {
                showToast('Vui lòng tick chọn ít nhất 1 mục để duyệt!', 'info');
                return;
            }
            showToast(`Đang duyệt ${checkedBoxes.length} mục đã chọn...`, 'info');
            for (const cb of checkedBoxes) {
                const id = cb.value;
                if (batchType === 'CHEER') await approveCheer(id);
                else if (batchType === 'DONOR') await approveDonor(id);
                else if (batchType === 'PROOF') await approveVoteProof(id);
                else if (batchType === 'QUEST') await approveSocialQuest(id);
                else if (batchType === 'GIFT') await approveGiftItem(id);
                else if (batchType === 'POST') await approveCommunityPost(id);
            }
            showToast(`✅ Đã duyệt thành công ${checkedBoxes.length} mục!`, 'success');
        };

        window.rejectSubmission = async function (colName, docId, label = 'mục này') {
            if (!isTeamAdmin()) return;
            const reason = prompt(`Nhập lý do từ chối duyệt ${label} (có thể bỏ trống):`, '');
            if (reason === null) return; // Admin bấm Hủy (Cancel)

            try {
                await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', colName, docId), {
                    status: 'REJECTED',
                    rejectReason: reason.trim(),
                    rejectedBy: currentUser.email,
                    rejectedAtMs: Date.now()
                });
                // Tự động nhận diện nếu lý do có chữ "trùng" -> nhảy Trùng bill / Trùng proof
                const isDup = reason.toLowerCase().includes('trùng');
                const donateStatus = isDup ? 'Trùng bill' : 'Từ chối';
                const voteStatus = isDup ? 'Trùng proof' : 'Từ chối';

                // Tự động cập nhật trạng thái sang Google Sheets
                if (colName === 'donors') {
                    const d = donors.find(item => item.id === docId);
                    const audit = donationAuditLogs.find(a => a.donorDocId === docId);
                    if (d) {
                        updateGoogleSheetStatus('DONATE', {
                            email: (audit && audit.email) || d.email || '',
                            name: (audit && audit.name) || d.name || '',
                            value: Number((audit && audit.amount) || d.amount || 0),
                            status: donateStatus
                        });
                    }
                } else if (colName === 'vote_proofs') {
                    const p = voteProofs.find(item => item.id === docId);
                    if (p) {
                        updateGoogleSheetStatus('VOTE', {
                            email: p.userEmail || '',
                            name: p.username || '',
                            value: Number(p.points || p.rawPoints || 0),
                            status: voteStatus
                        });
                    }
                }
                // Tự động gửi email thông báo từ chối về Gmail người dùng
                let targetEmail = '';
                let targetName = 'Carrot';
                if (colName === 'donors') {
                    const item = donors.find(x => x.id === docId);
                    targetEmail = item?.email || '';
                    targetName = item?.name || 'Carrot';
                } else if (colName === 'social_quests') {
                    const item = socialQuests.find(x => x.id === docId);
                    targetEmail = item?.email || '';
                    targetName = item?.displayName || 'Carrot';
                } else {
                    const item = voteProofs.find(x => x.id === docId);
                    targetEmail = item?.userEmail || '';
                    targetName = item?.username || 'Carrot';
                }
                sendRejectEmailNotification({
                    email: targetEmail,
                    name: targetName,
                    itemType: label,
                    reason: reason.trim()
                });
            } catch (err) {
                console.error(err);
                showToast('Lỗi khi từ chối duyệt. Vui lòng thử lại!', 'error');
            }
        };
        
        window.batchDeleteItems = async function (batchType) {
            if (!isTeamAdmin()) return;
            const checkedBoxes = Array.from(document.querySelectorAll(`input[type="checkbox"][data-batch-type="${batchType}"]:checked`));
            if (checkedBoxes.length === 0) {
                showToast('Vui lòng tick chọn ít nhất 1 mục để xóa!', 'info');
                return;
            }
            for (const cb of checkedBoxes) {
                const id = cb.value;
                if (batchType === 'CHEER') await deleteCheer(id);
                else if (batchType === 'DONOR') await deleteDonor(id);
                else if (batchType === 'PROOF') await deleteVoteProof(id);
                else if (batchType === 'QUEST') await deleteSocialQuest(id);
                else if (batchType === 'GIFT') await deleteGiftItem(id);
                else if (batchType === 'POST') await deleteCommunityPost(id);
            }
            showToast(`🗑️ Đã xóa ${checkedBoxes.length} mục đã chọn.`, 'info');
        };

        // =========================================================================
        // 11. LỊCH SỬ HOẠT ĐỘNG CHO NGƯỜI DÙNG & ADMIN
        // =========================================================================
        window.openActivityHistoryModal = function () {
            if (!isGoogleAccountLoggedIn()) {
                openAuthModal();
                showToast('Vui lòng đăng nhập tài khoản để xem lịch sử hoạt động của bạn!', 'info');
                return;
            }
            document.getElementById('activity-history-modal')?.classList.remove('hidden');
            loadHistoryLogsOnce();
            renderActivityHistoryModalContent();
        };

        window.closeActivityHistoryModal = function () {
            document.getElementById('activity-history-modal')?.classList.add('hidden');
        };

        window.switchAdminHistoryTab = function (tabKey) {
            adminHistoryTab = tabKey;
            renderActivityHistoryModalContent();
        };

        function renderActivityHistoryModalContent() {
            const titleEl = document.getElementById('history-modal-title');
            const bodyEl = document.getElementById('history-modal-body');
            if (!titleEl || !bodyEl || !isGoogleAccountLoggedIn()) return;

            if (isTeamAdmin()) {
                titleEl.textContent = 'Lịch Sử Hoạt Động Của Admin';
                const approvedDonors = donors.filter(d => d.status === 'APPROVED');
                const approvedProofs = voteProofs.filter(p => p.status === 'APPROVED');
                const approvedQuests = socialQuests.filter(q => q.status === 'APPROVED');
                const approvedGifts = giftItems.filter(g => g.status === 'APPROVED');
                const approvedPosts = communityPosts.filter(p => p.status === 'APPROVED');
                const approvedCheers = cheers.filter(c => c.status === 'APPROVED');
                                const rejectedItems = [
                    ...voteProofs.filter(p => p.status === 'REJECTED').map(p => ({
                        kind: '💧 Minh chứng Vote', title: `${p.username} (${p.rawPoints || 0} điểm)`,
                        owner: p.userEmail || '', reason: p.rejectReason || '', time: p.rejectedAtMs || p.createdAtMs
                    })),
                    ...socialQuests.filter(q => q.status === 'REJECTED').map(q => ({
                        kind: '📢 Bài truyền thông', title: `${q.displayName} • ${q.platform || 'MXH'}`,
                        owner: q.email || '', reason: q.rejectReason || '', time: q.rejectedAtMs || q.createdAtMs
                    })),
                    ...donors.filter(d => d.status === 'REJECTED').map(d => {
                        const audit = donationAuditLogs.find(a => a.donorDocId === d.id) || {};
                        return {
                            kind: '🥕 Minh chứng Donate', title: `${d.name} (${Number(audit.amount || 0).toLocaleString('vi-VN')}đ)`,
                            owner: audit.email || 'Ẩn danh', reason: d.rejectReason || '', time: d.rejectedAtMs || d.createdAtMs
                        };
                    }),
                    ...giftItems.filter(g => g.status === 'REJECTED').map(g => ({
                        kind: '🎁 Quà đóng góp', title: `${g.title} (${g.cost} 🥕)`,
                        owner: g.creatorEmail || g.donorName || '', reason: g.rejectReason || '', time: g.rejectedAtMs || g.createdAtMs
                    })),
                    ...communityPosts.filter(p => p.status === 'REJECTED').map(p => ({
                        kind: '✨ Bài Bảng tin', title: p.title,
                        owner: p.creatorEmail || p.author || '', reason: p.rejectReason || '', time: p.rejectedAtMs || p.createdAtMs
                    }))
                ].sort((a, b) => (b.time || 0) - (a.time || 0));

                const tabs = [
                    { key: 'DONATE', label: '🥕 Donate (' + approvedDonors.length + ')' },
                    { key: 'PROOF', label: '💧 Vote (' + approvedProofs.length + ')' },
                    { key: 'QUEST', label: '📢 Nhiệm vụ (' + approvedQuests.length + ')' },
                    { key: 'REDEMPTION', label: '📦 Đơn đổi quà (' + redemptions.length + ')' },
                    { key: 'GIFT', label: '🎁 Gian hàng (' + approvedGifts.length + ')' },
                    { key: 'POST', label: '✨ Bảng tin (' + approvedPosts.length + ')' },
                    { key: 'CHEER', label: '🧡 Lời chúc (' + approvedCheers.length + ')' },
                    { key: 'REJECTED', label: '❌ Từ chối duyệt (' + rejectedItems.length + ')' }
                ];

                let listHTML = '';
                if (adminHistoryTab === 'DONATE') {
                    listHTML = approvedDonors.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có lượt Donate nào được duyệt.</p>`
                        : approvedDonors.map(d => {
                            const audit = donationAuditLogs.find(a => a.donorDocId === d.id) || {};
                            const currentCarrots = audit.approvedCarrots !== undefined
                                ? Number(audit.approvedCarrots)
                                : Math.floor(Math.max(0, Number(audit.amount || 0)) / 50000);
                            return `
                                <div class="p-3.5 rounded-2xl bg-white border border-[#FFA239]/50 space-y-2 text-xs">
                                    <div class="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p class="font-extrabold text-[#476038]">🥕 ${escapeHTML(d.name)}</p>
                                            <p class="text-[11px] text-[#6F4E37]">“${escapeHTML(d.note)}”</p>
                                        </div>
                                        <span class="text-[10px] text-[#808080]">${formatDateTimeVN(d.createdAtMs)}</span>
                                    </div>
                                    <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#808080]/15">
                                        <span class="text-[11px] text-[#6F4E37]">Email: <strong>${escapeHTML(audit.email || 'Ẩn danh')}</strong> • Số tiền: <strong>${Number(audit.amount || 0).toLocaleString('vi-VN')}đ</strong></span>
                                        <div class="flex items-center gap-1.5">
                                            <label class="text-[11px] font-bold text-[#476038]">Carrot cộng:</label>
                                            <input type="number" id="edit-approved-carrot-${d.id}" min="1" value="${currentCarrots}"
                                                   class="w-16 px-2 py-1 rounded-lg bg-[#FFEDB9] border border-[#FFA239] text-xs font-extrabold text-[#476038] text-center">
                                            <button type="button" onclick="updateApprovedDonorCarrots('${d.id}', document.getElementById('edit-approved-carrot-${d.id}').value)"
                                                    class="px-2.5 py-1 rounded-lg bg-[#476038] hover:bg-[#476038]/90 text-white text-[11px] font-bold cursor-pointer">
                                                Lưu
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('');
                } else if (adminHistoryTab === 'PROOF') {
                    listHTML = approvedProofs.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có phiếu Vote nào được duyệt.</p>`
                        : approvedProofs.map(p => {
                            const waterVal = Number(p.waterEarned || p.rawPoints || (Number(p.points || 0) * 3) || 0);
                            return `
                                <div class="p-3.5 rounded-2xl bg-white border border-[#FFA239]/50 space-y-2 text-xs">
                                    <div class="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <p class="font-extrabold text-[#476038]">💧 ${escapeHTML(p.username)} <span class="text-[11px] font-normal text-[#6F4E37]">(${escapeHTML(p.userEmail || '')})</span></p>
                                            <p class="text-[11px] text-[#6F4E37]">Điểm khai báo: <strong>${p.rawPoints || (Number(p.points || 0) * 3) || 0}</strong></p>
                                        </div>
                                        <span class="text-[10px] text-[#808080]">${formatDateTimeVN(p.createdAtMs)}</span>
                                    </div>
                                    <div class="flex flex-wrap items-center justify-end gap-1.5 pt-1.5 border-t border-[#808080]/15">
                                        <label class="text-[11px] font-bold text-[#476038]">Giọt nước đã duyệt:</label>
                                        <input type="number" id="edit-approved-water-${p.id}" value="${Number(p.waterEarned || p.rawPoints || (Number(p.points || 0) * 3) || 0)}"" min="1" max="150" oninput="if(this.value > 150) { this.value = 150; showToast('Tối đa chỉ được nhập 150 giọt nước!', 'info'); }"
                                               class="w-20 px-2 py-1 rounded-lg bg-[#E0F2FE] border border-[#38BDF8] text-xs font-extrabold text-[#476038] text-center">
                                        <button type="button" onclick="updateApprovedVoteProofWater('${p.id}', document.getElementById('edit-approved-water-${p.id}').value)"
                                                class="px-2.5 py-1 rounded-lg bg-[#476038] hover:bg-[#476038]/90 text-white text-[11px] font-bold cursor-pointer">
                                            Lưu
                                        </button>
                                                                    </div>
                                </div>
                            `;
                        }).join('');
                } else if (adminHistoryTab === 'QUEST') {
                    listHTML = approvedQuests.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có nhiệm vụ đăng bài nào được duyệt.</p>`
                        : approvedQuests.map(q => `
                            <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/50 flex items-center justify-between gap-2 text-xs">
                                <div>
                                    <p class="font-extrabold text-[#476038]">📢 ${escapeHTML(q.displayName)} <span class="text-[#38BDF8]">(+${q.approvedWater || 1} 💧)</span></p>
                                    <p class="text-[11px] text-[#6F4E37]">${escapeHTML(q.linkOrNote || '')} • ${escapeHTML(q.email || '')}</p>
                                </div>
                                <span class="text-[10px] text-[#808080]">${formatDateTimeVN(q.createdAtMs)}</span>
                            </div>
                        `).join('');
                } else if (adminHistoryTab === 'REDEMPTION') {
                    listHTML = redemptions.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có đơn đổi quà nào.</p>`
                        : redemptions.map(r => `
                            <div class="p-3.5 rounded-2xl bg-white border border-[#FFA239]/50 space-y-1 text-xs">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <p class="font-extrabold text-[#476038]">🎁 ${escapeHTML(r.giftTitle || '')} <span class="text-[#FFA239]">(-${r.cost || 0} 🥕)</span></p>
                                    <span class="text-[10px] text-[#808080]">${formatDateTimeVN(r.createdAtMs)}</span>
                                </div>
                                <p class="text-[#6F4E37]"><strong>Người đổi:</strong> ${escapeHTML(r.userEmail || '')}</p>
                                <p class="text-[#6F4E37]"><strong>Người nhận:</strong> ${escapeHTML(r.receiverName || '')} • <strong>Liên hệ:</strong> ${escapeHTML(r.receiverContact || '')}</p>
                                <p class="text-[#6F4E37]"><strong>Nhận hàng:</strong> <span class="font-bold text-[#476038]">${escapeHTML(r.deliveryMethod || 'Ship')}</span>${r.receiverAddress ? ` • <strong>Địa chỉ:</strong> ${escapeHTML(r.receiverAddress)}` : ''}</p>
                            </div>
                        `).join('');
                } else if (adminHistoryTab === 'GIFT') {
                    listHTML = approvedGifts.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có phần quà nào được duyệt.</p>`
                        : approvedGifts.map(g => `
                            <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div class="min-w-0">
                                <p class="font-extrabold text-[#476038]">🎁 ${escapeHTML(g.title)} (${g.cost} 🥕 • Còn ${g.stock} suất)</p>
                                <p class="text-[11px] text-[#6F4E37]">${escapeHTML(g.shipping || '')} • Đóng góp: ${escapeHTML(g.donorName || '')}</p>
                            </div>
                            <div class="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                                <span class="text-[10px] text-[#808080]">${formatDateTimeVN(g.createdAtMs)}</span>
                                <button type="button" onclick="openAdminReviewModal('GIFT', '${g.id}')"
                                        class="px-2.5 py-1 rounded-lg bg-[#FFEDB9] hover:bg-[#FFA239]/30 border border-[#FFA239] text-[#476038] text-[10px] font-bold cursor-pointer">
                                    🔍 Xem chi tiết
                                </button>
                            </div>
                        </div>
                        `).join('');
                } else if (adminHistoryTab === 'POST') {
                    listHTML = approvedPosts.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có bài đăng nào được duyệt.</p>`
                        : approvedPosts.map(p => `
                            <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/50 flex items-center justify-between gap-2 text-xs">
                                <div>
                                    <p class="font-extrabold text-[#476038]">✨ ${escapeHTML(p.title)}</p>
                                    <p class="text-[11px] text-[#6F4E37]">Tổ chức: ${escapeHTML(p.author)} • ${escapeHTML(p.startTime || '')} → ${escapeHTML(p.endTime || '')}</p>
                                </div>
                                <span class="text-[10px] text-[#808080]">${formatDateTimeVN(p.createdAtMs)}</span>
                            </div>
                        `).join('');
                                    } else if (adminHistoryTab === 'REJECTED') {
                    listHTML = rejectedItems.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có mục nào bị từ chối duyệt.</p>`
                        : rejectedItems.map(item => `
                            <div class="p-3.5 rounded-2xl bg-red-50 border border-red-200 space-y-1 text-xs">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <p class="font-extrabold text-red-700">${escapeHTML(item.kind)} • ${escapeHTML(item.title)}</p>
                                    <span class="text-[10px] text-[#808080]">${formatDateTimeVN(item.time)}</span>
                                </div>
                                ${item.owner ? `<p class="text-[11px] text-[#6F4E37]"><strong>Người gửi:</strong> ${escapeHTML(item.owner)}</p>` : ''}
                                <p class="text-[11px] text-red-700 bg-white/80 rounded-xl px-2.5 py-1.5 border border-red-200">
                                    <strong>Lý do từ chối:</strong> ${item.reason ? escapeHTML(item.reason) : '<em>Không ghi lý do</em>'}
                                </p>
                            </div>
                        `).join('');
                } else {
                    listHTML = approvedCheers.length === 0
                        ? `<p class="text-xs text-[#808080] text-center py-6">Chưa có lời chúc nào được duyệt.</p>`
                        : approvedCheers.map(c => `
                            <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/50 flex items-center justify-between gap-2 text-xs">
                                <div>
                                    <p class="font-extrabold text-[#476038]">🧡 ${escapeHTML(c.name)}</p>
                                    <p class="text-[11px] text-[#6F4E37]">“${escapeHTML(c.message)}”</p>
                                </div>
                                <span class="text-[10px] text-[#808080]">${formatDateTimeVN(c.createdAtMs)}</span>
                            </div>
                        `).join('');
                }

                bodyEl.innerHTML = `
                    <div class="flex flex-wrap gap-1.5">
                        ${tabs.map(t => `
                            <button type="button" onclick="switchAdminHistoryTab('${t.key}')"
                                    class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${adminHistoryTab === t.key ? 'tab-active' : 'bg-[#FFEDB9] text-[#476038]'}">
                                ${t.label}
                            </button>
                        `).join('')}
                    </div>
                    <div class="space-y-2 max-h-[55vh] overflow-y-auto pr-1">${listHTML}</div>
                `;
            } else {
                titleEl.textContent = 'Lịch Sử Hoạt Động Của Bạn';
                const myEmail = (currentUser.email || '').trim().toLowerCase();
                const myLogs = activityLogs.filter(l => (l.userEmail || '').trim().toLowerCase() === myEmail);

                const totalWaterEarned = myLogs
                    .filter(l => l.currencyType === 'WATER' && Number(l.amount || 0) > 0)
                    .reduce((sum, l) => sum + Number(l.amount || 0), 0);

                const totalCarrotsEarned = myLogs
                    .filter(l => l.currencyType === 'CARROT' && Number(l.amount || 0) > 0)
                    .reduce((sum, l) => sum + Number(l.amount || 0), 0);

                const myPostsCount = communityPosts.filter(
                    p => (p.creatorEmail && p.creatorEmail === myEmail) || (firebaseUser && p.creatorUid && p.creatorUid === firebaseUser.uid)
                ).length;

                const myGifts = giftItems.filter(
                    g => (g.creatorEmail && g.creatorEmail === myEmail) || (firebaseUser && g.creatorUid && g.creatorUid === firebaseUser.uid)
                );

                const myRedeemedItems = redemptions.filter(
                    r => (r.userEmail || '').trim().toLowerCase() === myEmail
                );

                const mySavedQuotes = getSavedJunQuotes();
                const myRejectedItems = [
                    ...voteProofs.filter(p => p.status === 'REJECTED' && (p.userEmail || '').trim().toLowerCase() === myEmail).map(p => ({
                        kind: '💧 Minh chứng Vote', title: `${p.rawPoints || 0} điểm bình chọn`,
                        reason: p.rejectReason || '', time: p.rejectedAtMs || p.createdAtMs
                    })),
                    ...socialQuests.filter(q => q.status === 'REJECTED' && (q.email || '').trim().toLowerCase() === myEmail).map(q => ({
                        kind: '📢 Bài truyền thông', title: `${q.platform || 'MXH'} • ${q.linkOrNote || ''}`,
                        reason: q.rejectReason || '', time: q.rejectedAtMs || q.createdAtMs
                    })),
                    ...donors.filter(d => {
                        if (d.status !== 'REJECTED') return false;
                        const audit = donationAuditLogs.find(a => a.donorDocId === d.id);
                        return (audit && (audit.email || '').trim().toLowerCase() === myEmail) || (firebaseUser && d.creatorUid === firebaseUser.uid);
                    }).map(d => ({
                        kind: '🥕 Minh chứng Donate', title: d.name,
                        reason: d.rejectReason || '', time: d.rejectedAtMs || d.createdAtMs
                    })),
                    ...giftItems.filter(g => g.status === 'REJECTED' && ((g.creatorEmail && g.creatorEmail === myEmail) || (firebaseUser && g.creatorUid === firebaseUser.uid))).map(g => ({
                        kind: '🎁 Quà đóng góp', title: g.title,
                        reason: g.rejectReason || '', time: g.rejectedAtMs || g.createdAtMs
                    })),
                    ...communityPosts.filter(p => p.status === 'REJECTED' && ((p.creatorEmail && p.creatorEmail === myEmail) || (firebaseUser && p.creatorUid === firebaseUser.uid))).map(p => ({
                        kind: '✨ Bài Bảng tin', title: p.title,
                        reason: p.rejectReason || '', time: p.rejectedAtMs || p.createdAtMs
                    }))
                ].sort((a, b) => (b.time || 0) - (a.time || 0));

                const myGiftIds = new Set(myGifts.map(g => g.id));
                const myGiftRedemptions = redemptions.filter(r =>
                    myGiftIds.has(r.giftId) ||
                    (r.giftCreatorEmail && r.giftCreatorEmail === myEmail) ||
                    (firebaseUser && r.giftCreatorUid && r.giftCreatorUid === firebaseUser.uid)
                );

                bodyEl.innerHTML = `
                    <div class="p-3.5 rounded-2xl bg-[#FFF0BE]/70 border border-[#FFA239] space-y-1 text-[11px] text-[#6F4E37] leading-relaxed">
                        <p class="font-extrabold text-[#476038]">📖 Hướng dẫn nhanh Lịch sử hoạt động:</p>
                        <ul class="list-disc pl-4 space-y-0.5">
                            <li><strong class="text-[#476038]">Tổng quan ví:</strong> Xem tổng số <strong>Giọt nước 💧</strong>, <strong>Carrot 🥕</strong>, bài <strong>PJ/GA</strong> và số quà <strong>Gian hàng</strong> bạn đã đóng góp.</li>
                            <li><strong class="text-[#476038]">Tab 🎁 Quà bạn đã đổi:</strong> Theo dõi lại toàn bộ phần quà bạn đã đổi, hình thức nhận và địa chỉ giao hàng.</li>
                            <li><strong class="text-[#476038]">Tab 💌 Thư viện lời chúc:</strong> Xem lại những lời chúc từ Jun Phạm đã nhận khi điểm danh <em>(lưu trên trình duyệt hiện tại)</em>.</li>
                            <li><strong class="text-[#476038]">Tab ❌ Từ chối duyệt:</strong> Xem lại các minh chứng hoặc bài đăng không được duyệt kèm lý do từ Admin (nếu có).</li>
                            <li><strong class="text-[#476038]">Dành cho CTV:</strong> Nếu có đóng góp quà vào Gian hàng, bạn sẽ tự động được gắn huy hiệu <strong>CTV</strong> (trừ Admin) và xem được danh sách người đã đổi quà ngay tại đây.</li>
                        </ul>
                    </div>

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                        <div class="p-3 rounded-2xl bg-[#E0F2FE] border border-[#38BDF8]">
                            <p class="text-[10px] font-bold text-[#6F4E37]">💧 Giọt nước đã tích</p>
                            <p class="text-base font-extrabold text-[#476038]">${totalWaterEarned} 💧</p>
                        </div>
                        <div class="p-3 rounded-2xl bg-[#FFEDB9] border border-[#FFA239]">
                            <p class="text-[10px] font-bold text-[#6F4E37]">🥕 Carrot đã tích lũy</p>
                            <p class="text-base font-extrabold text-[#FFA239]">${totalCarrotsEarned} 🥕</p>
                        </div>
                        <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/50">
                            <p class="text-[10px] font-bold text-[#6F4E37]">📢 Bài PJ / GA đã đăng</p>
                            <p class="text-base font-extrabold text-[#476038]">${myPostsCount}</p>
                        </div>
                        <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/50">
                            <p class="text-[10px] font-bold text-[#6F4E37]">🎁 Quà đã đóng góp</p>
                            <p class="text-base font-extrabold text-[#476038]">${myGifts.length}</p>
                        </div>
                    </div>

                    ${myGifts.length > 0 ? `
                        <div class="p-4 rounded-2xl bg-[#FFEDB9]/65 border border-[#FFA239] space-y-2.5">
                            <div class="flex items-center justify-between gap-2">
                                <p class="text-xs font-extrabold text-[#476038]">📦 Danh Sách Người Đã Đổi Quà Của Bạn (CTV)</p>
                                <span class="px-2 py-0.5 rounded-full bg-[#476038] text-white text-[10px] font-bold">${myGiftRedemptions.length} lượt đổi</span>
                            </div>
                            ${myGiftRedemptions.length === 0 ? `
                                <p class="text-xs text-[#6F4E37]">Chưa có người dùng nào đổi quà do bạn đóng góp.</p>
                            ` : `
                                <div class="space-y-2 max-h-[30vh] overflow-y-auto pr-1">
                            ${myGiftRedemptions.map(r => `
                                        <div onclick="openRedemptionDetailModal('${r.id}')"
                                             class="p-3 rounded-xl bg-white hover:bg-[#FFEDB9]/55 border border-[#FFA239]/45 space-y-1 text-xs cursor-pointer transition">
                                            <div class="flex items-center justify-between gap-2">
                                                <p class="font-extrabold text-[#476038]">🎁 ${escapeHTML(r.giftTitle || '')}</p>
                                                <span class="text-[10px] font-bold text-[#FFA239] underline shrink-0">Xem chi tiết →</span>
                                            </div>
                                            <p class="text-[#6F4E37]"><strong>Người nhận:</strong> ${escapeHTML(r.receiverName || '')} • <strong>Nhận hàng:</strong> ${escapeHTML(r.deliveryMethod || 'Ship')}</p>
                                        </div>
                                    `).join('')}
                                </div>
                            `}
                        </div>
                    ` : ''}

                    <div class="flex flex-wrap gap-1.5 pt-1 border-t border-[#808080]/20">
                        <button type="button" onclick="switchUserHistoryTab('GIFT_REDEEMED')"
                                class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${userHistoryTab === 'GIFT_REDEEMED' ? 'tab-active' : 'bg-[#FFEDB9]/70 text-[#476038]'}">
                            🎁 Quà bạn đã đổi (${myRedeemedItems.length})
                        </button>
                        <button type="button" onclick="switchUserHistoryTab('QUOTES')"
                                class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${userHistoryTab === 'QUOTES' ? 'tab-active' : 'bg-[#FFEDB9]/70 text-[#476038]'}">
                            💌 Thư viện lời chúc (${mySavedQuotes.length})
                        </button>
                        <button type="button" onclick="switchUserHistoryTab('REJECTED')"
                                class="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${userHistoryTab === 'REJECTED' ? 'tab-active' : 'bg-red-50 text-red-700 border border-red-200'}">
                            ❌ Từ chối duyệt (${myRejectedItems.length})
                        </button>
                    </div>

                    ${userHistoryTab === 'GIFT_REDEEMED' ? `
                        <div class="p-4 rounded-2xl bg-white border-2 border-[#476038]/30 space-y-2.5">
                            ${myRedeemedItems.length === 0 ? `
                                <p class="text-xs text-[#6F4E37] text-center py-3">Bạn chưa đổi phần quà nào.</p>
                            ` : `
                                <div class="space-y-2 max-h-[35vh] overflow-y-auto pr-1">
                                    ${myRedeemedItems.map(r => `
                                        <div class="p-3 rounded-xl bg-[#FFEDB9]/40 border border-[#FFA239]/50 space-y-1 text-xs">
                                            <div class="flex items-center justify-between gap-2">
                                                <p class="font-extrabold text-[#476038]">🎁 ${escapeHTML(r.giftTitle || '')}</p>
                                                <span class="px-2 py-0.5 rounded-full bg-white text-[#FFA239] font-extrabold text-[10px]">-${r.cost || 0} 🥕</span>
                                            </div>
                                            <p class="text-[#6F4E37]"><strong>Nhận hàng:</strong> ${escapeHTML(r.deliveryMethod || 'Ship')}</p>
                                            ${r.receiverAddress ? `<p class="text-[#6F4E37]"><strong>Địa chỉ:</strong> ${escapeHTML(r.receiverAddress)}</p>` : ''}
                                            <p class="text-[10px] text-[#808080]">${formatDateTimeVN(r.createdAtMs)}</p>
                                        </div>
                                    `).join('')}
                                </div>
                            `}
                        </div>
                                            ` : userHistoryTab === 'REJECTED' ? `
                        <div class="p-4 rounded-2xl bg-red-50/70 border-2 border-red-200 space-y-2.5">
                            ${myRejectedItems.length === 0 ? `
                                <p class="text-xs text-[#6F4E37] text-center py-3">Bạn chưa có minh chứng hoặc bài đăng nào bị từ chối.</p>
                            ` : `
                                <div class="space-y-2 max-h-[35vh] overflow-y-auto pr-1">
                                    ${myRejectedItems.map(item => `
                                        <div class="p-3 rounded-xl bg-white border border-red-200 space-y-1 text-xs">
                                            <div class="flex items-center justify-between gap-2">
                                                <p class="font-extrabold text-red-700">${escapeHTML(item.kind)}</p>
                                                <span class="text-[10px] text-[#808080]">${formatDateTimeVN(item.time)}</span>
                                            </div>
                                            <p class="font-bold text-[#476038] break-words">${escapeHTML(item.title)}</p>
                                            <p class="text-[11px] text-red-700 bg-red-50 rounded-lg px-2.5 py-1.5">
                                                <strong>Lý do từ chối:</strong> ${item.reason ? escapeHTML(item.reason) : '<em>Không ghi lý do</em>'}
                                            </p>
                                        </div>
                                    `).join('')}
                                </div>
                            `}
                        </div>
                    ` : `
                        <div class="p-4 rounded-2xl bg-[#FFEDB9]/55 border-2 border-[#FFA239] space-y-2.5">
                            ${mySavedQuotes.length === 0 ? `
                                <p class="text-xs text-[#6F4E37] text-center py-3">Bạn chưa nhận lời chúc nào. Hãy bấm Điểm danh hôm nay để nhận thông điệp từ Jun Phạm nhé!</p>
                            ` : `
                                <div class="space-y-2 max-h-[35vh] overflow-y-auto pr-1">
                                    ${mySavedQuotes.map(q => `
                                        <div class="p-3 rounded-xl bg-white border border-[#FFA239]/50 space-y-1 text-xs">
                                            <p class="font-bold text-[#476038] italic leading-relaxed">“${escapeHTML(q.text)}”</p>
                                            <p class="text-[10px] text-[#808080]">Ngày nhận: ${escapeHTML(q.date)}</p>
                                        </div>
                                    `).join('')}
                                </div>
                            `}
                        </div>
                    `}

                    <div class="space-y-2">
                        <p class="text-xs font-extrabold text-[#476038]">Chi tiết lịch sử nhận Giọt nước 💧 & Carrot 🥕:</p>
                        ${myLogs.length === 0 ? `
                            <p class="text-xs text-[#808080] text-center py-4 bg-white rounded-2xl border border-[#808080]/20">Chưa có lịch sử nhận Giọt nước hoặc Carrot nào.</p>
                        ` : `
                            <div class="space-y-2 max-h-[35vh] overflow-y-auto pr-1">
                                ${myLogs.map(l => {
                                    const isWater = l.currencyType === 'WATER';
                                    const amt = Number(l.amount || 0);
                                    const sign = amt > 0 ? '+' : '';
                                    return `
                                        <div class="p-3 rounded-2xl bg-white border border-[#FFA239]/40 flex items-center justify-between gap-2 text-xs">
                                            <div>
                                                <p class="font-bold text-[#476038]">${isWater ? '💧' : '🥕'} ${escapeHTML(l.sourceLabel || '')}</p>
                                                ${l.detailText ? `<p class="text-[11px] text-[#6F4E37]">${escapeHTML(l.detailText)}</p>` : ''}
                                                <p class="text-[10px] text-[#808080] mt-0.5">${formatDateTimeVN(l.createdAtMs)}</p>
                                            </div>
                                            <span class="px-2.5 py-1 rounded-full font-extrabold text-xs shrink-0 ${isWater ? 'bg-[#E0F2FE] text-[#476038]' : 'bg-[#FFEDB9] text-[#FFA239]'}">
                                                ${sign}${amt} ${isWater ? '💧' : '🥕'}
                                            </span>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                `;
            }
        }

        // =========================================================================
        // 12. XEM CHI TIẾT CHO MỌI NGƯỜI DÙNG & ADMIN DUYỆT
        // =========================================================================
        let activeCarouselTimer = null;

        function stopActiveCarousel() {
            if (activeCarouselTimer) {
                clearInterval(activeCarouselTimer);
                activeCarouselTimer = null;
            }
        }

        window.moveCarouselSlide = function (carouselId, delta) {
            const root = document.getElementById(carouselId);
            if (!root) return;
            const total = Number(root.dataset.total || 0);
            if (total <= 1) return;
            let idx = Number(root.dataset.index || 0);
            idx = (idx + delta + total) % total;
            window.goToCarouselSlide(carouselId, idx);
        };

        window.goToCarouselSlide = function (carouselId, targetIdx) {
            const root = document.getElementById(carouselId);
            if (!root) return;
            const track = root.querySelector('.carousel-track');
            const counter = root.querySelector('.carousel-counter');
            const dots = root.querySelectorAll('.carousel-dot');
            const total = Number(root.dataset.total || 0);
            if (!track || total === 0) return;

            const idx = ((targetIdx % total) + total) % total;
            root.dataset.index = String(idx);
            track.style.transform = `translateX(-${idx * 100}%)`;
            if (counter) counter.textContent = `${idx + 1} / ${total}`;
            dots.forEach((d, i) => {
                d.className = i === idx
                    ? 'carousel-dot w-5 h-2 rounded-full bg-[#FFA239] transition-all cursor-pointer'
                    : 'carousel-dot w-2 h-2 rounded-full bg-white/80 hover:bg-white transition-all cursor-pointer';
            });
        };

        window.startCarouselAutoPlay = function (carouselId, intervalMs = 3500) {
            stopActiveCarousel();
            const root = document.getElementById(carouselId);
            if (!root) return;
            const total = Number(root.dataset.total || 0);
            if (total <= 1) return;
            activeCarouselTimer = setInterval(() => {
                if (!document.getElementById(carouselId)) {
                    stopActiveCarousel();
                    return;
                }
                window.moveCarouselSlide(carouselId, 1);
            }, intervalMs);
        };

        function buildImageCarouselHTML(imagesArr, altPrefix = 'Ảnh', carouselId = 'main-carousel') {
            const list = (imagesArr || []).filter(Boolean);
            if (list.length === 0) return '';
            const total = list.length;

            const slidesHTML = list.map((src, idx) => {
                const raw = String(src).trim();
                const isDataUrl = raw.startsWith('data:image/');
                const formatted = formatImageOrLink(raw);
                const driveMatch = raw.match(/\/d\/([a-zA-Z0-9_-]+)/) || raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
                const fallback = driveMatch && driveMatch[1]
                    ? `https://drive.google.com/thumbnail?id=${driveMatch[1]}&sz=w1000`
                    : formatted;
                return `
                    <div class="w-full shrink-0 flex flex-col items-center justify-center bg-white p-2">
                        <img src="${escapeHTML(formatted)}"
                             onerror="if(this.src !== '${escapeHTML(fallback)}') { this.src = '${escapeHTML(fallback)}'; } else { this.style.display='none'; }"
                             alt="${escapeHTML(altPrefix)} #${idx + 1}"
                             class="w-full h-[260px] sm:h-[320px] object-contain mx-auto rounded-xl">
                        ${!isDataUrl ? `
                            <a href="${escapeHTML(raw)}" target="_blank" rel="noopener noreferrer"
                               class="mt-2 inline-flex items-center px-3 py-1 rounded-lg bg-[#FFEDB9] border border-[#FFA239] text-[11px] font-bold text-[#476038] hover:bg-[#FFA259]/30 transition">
                                Mở ảnh gốc #${idx + 1} ↗
                            </a>
                        ` : ''}
                    </div>
                `;
            }).join('');

            return `
                <div id="${carouselId}" data-index="0" data-total="${total}"
                     class="relative rounded-2xl overflow-hidden border border-[#FFA239]/60 bg-white select-none shadow-sm">
                    <div class="carousel-track flex transition-transform duration-500 ease-out" style="transform: translateX(0%);">
                        ${slidesHTML}
                    </div>
                    ${total > 1 ? `
                        <button type="button" onclick="moveCarouselSlide('${carouselId}', -1)"
                                aria-label="Ảnh trước"
                                class="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white text-xl font-bold flex items-center justify-center shadow-lg cursor-pointer transition">
                            ‹
                        </button>
                        <button type="button" onclick="moveCarouselSlide('${carouselId}', 1)"
                                aria-label="Ảnh sau"
                                class="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 text-white text-xl font-bold flex items-center justify-center shadow-lg cursor-pointer transition">
                            ›
                        </button>
                        <span class="carousel-counter absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-bold">
                            1 / ${total}
                        </span>
                        <div class="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/35 px-2.5 py-1.5 rounded-full">
                            ${list.map((_, i) => `
                                <button type="button" onclick="goToCarouselSlide('${carouselId}', ${i})"
                                        aria-label="Tới ảnh ${i + 1}"
                                        class="carousel-dot ${i === 0 ? 'w-5 h-2 rounded-full bg-[#FFA239]' : 'w-2 h-2 rounded-full bg-white/80 hover:bg-white'} transition-all cursor-pointer"></button>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }

        window.openItemDetailModal = function (kind, id) {
            const modal = document.getElementById('item-detail-modal');
            const header = document.getElementById('detail-modal-header');
            const body = document.getElementById('detail-modal-body');
            if (!modal || !header || !body) return;

            if (kind === 'GIFT') {
                const g = giftItems.find(item => item.id === id);
                if (!g) return;
                header.textContent = 'Chi Tiết Phần Quà Gian Hàng';
                const imgSrc = formatImageOrLink(g.image) || 'https://placehold.co/600x400/FFA239/FFFFFF?text=Qua+Carrot';
                const outOfStock = Number(g.stock || 0) <= 0;
                const shippingLabel = g.shipping || 'Người nhận trả ship';
                
                const giftImagesArr = Array.isArray(g.images) && g.images.length > 0 ? g.images : [imgSrc];
                const galleryHTML = buildImageCarouselHTML(giftImagesArr, g.title, 'gift-detail-carousel');

                                body.innerHTML = `
                    ${galleryHTML}
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="px-3 py-1 rounded-full bg-[#476038] text-white text-xs font-bold">${g.cost} 🥕</span>
                        <span class="px-3 py-1 rounded-full bg-[#FFEDB9] border border-[#FFA239] text-[#476038] text-xs font-bold">Còn ${g.stock} suất</span>
                        <span class="px-3 py-1 rounded-full bg-[#808000] text-white text-xs font-bold">🚚 ${escapeHTML(shippingLabel)}</span>
                        <span class="px-3 py-1 rounded-full bg-[#FFF0BE] border border-[#FFA239] text-[#476038] text-xs font-bold">
                            ${g.isAnonymous || g.donorName === 'Carrot Ẩn Danh'
                                ? '🎁 Quà của Carrot Ẩn Danh'
                                : `🎁 Quà của Carrot: "${escapeHTML(g.donorName || 'Carrot Đóng Góp')}"`}
                        </span>
                    </div>
                    <h4 class="text-lg font-extrabold text-[#476038]">${escapeHTML(g.title)}</h4>
                    <p class="text-xs sm:text-sm text-[#6F4E37] leading-relaxed whitespace-pre-line">${escapeHTML(g.desc)}</p>
                    ${g.note ? `
                        <div class="p-3 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] text-xs text-[#6F4E37]">
                            <strong class="text-[#476038]">📌 Ghi chú thêm:</strong> ${escapeHTML(g.note)}
                        </div>
                    ` : ''}
                    <div class="pt-2 flex justify-end gap-2">
                        <button onclick="closeItemDetailModal()" class="px-4 py-2.5 rounded-xl bg-white border border-[#808080]/40 text-[#6F4E37] font-bold text-xs cursor-pointer">Đóng</button>
                        ${g.status === 'APPROVED' ? `
                            <button onclick="closeItemDetailModal(); openRedeemModal('${g.id}');" ${outOfStock ? 'disabled' : ''}
                                    class="px-5 py-2.5 rounded-xl font-bold text-xs shadow cursor-pointer ${outOfStock ? 'bg-[#808080]/30 text-[#808080]' : 'carrot-btn-gradient text-white'}">
                                ${outOfStock ? 'Đã Hết Quà' : `Đổi Ngay (${g.cost} 🥕)`}
                            </button>
                        ` : ''}
                    </div>
                `;
            } else if (kind === 'POST') {
                const p = communityPosts.find(item => item.id === id);
                if (!p) return;
                header.textContent = 'Chi Tiết Project / Giveaway';
                const imgSrc = formatImageOrLink(p.image);
                const pct = p.showProgress
                    ? Math.min(100, Math.round((Number(p.progressCurrent || 0) / Math.max(1, Number(p.progressTarget || 1))) * 100))
                    : 0;
                const postImagesArr = Array.isArray(p.images) && p.images.length > 0
                    ? p.images
                    : (p.image ? [p.image] : []);
                const postGalleryHTML = buildImageCarouselHTML(postImagesArr, p.title, 'post-detail-carousel');

                body.innerHTML = `
                    ${postGalleryHTML}
                    <h4 class="text-lg font-extrabold text-[#476038] leading-snug">${escapeHTML(p.title)}</h4>
                 <div class="flex flex-wrap items-center gap-3 text-xs font-bold text-[#6F4E37]">
                        <span>👤 Tổ chức: <strong class="text-[#476038]">${escapeHTML(p.author)}</strong></span>
                        ${(p.startTime || p.endTime) ? `<span>🗓️ ${escapeHTML(p.startTime || '')} → ${escapeHTML(p.endTime || '')}</span>` : ''}
                    </div>
                    ${p.showProgress ? `
                        <div class="p-3 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1.5">
                            <div class="flex items-center justify-between text-xs font-bold">
                                <span class="text-[#476038]">Tiến độ mục tiêu:</span>
                                <span class="text-[#FFA239]">${p.progressCurrent} / ${p.progressTarget} ${escapeHTML(p.progressUnit || '')} (${pct}%)</span>
                            </div>
                            <div class="w-full h-2.5 rounded-full bg-white overflow-hidden">
                                <div class="h-full carrot-btn-gradient" style="width: ${pct}%"></div>
                            </div>
                        </div>
                    ` : ''}
                    <div class="p-4 rounded-2xl bg-white border border-[#808080]/25 text-xs sm:text-sm text-[#6F4E37] leading-relaxed whitespace-pre-line">${escapeHTML(p.desc)}</div>
                    <div class="pt-2 flex flex-wrap items-center justify-end gap-2">
                        ${p.link ? `
                            <a href="${escapeHTML(p.link)}" target="_blank" rel="noopener noreferrer"
                               class="px-4 py-2.5 rounded-xl carrot-btn-gradient text-white font-bold text-xs shadow">
                                Mở Bài Viết Gốc ↗
                            </a>
                        ` : ''}
                        <button onclick="closeItemDetailModal()" class="px-4 py-2.5 rounded-xl bg-white border border-[#808080]/40 text-[#6F4E37] font-bold text-xs cursor-pointer">Đóng</button>
                    </div>
                `;
            }

            modal.classList.remove('hidden');
            if (kind === 'GIFT') startCarouselAutoPlay('gift-detail-carousel', 3500);
            else if (kind === 'POST') startCarouselAutoPlay('post-detail-carousel', 3500);
        };

        window.closeItemDetailModal = function () {
            stopActiveCarousel();
            document.getElementById('item-detail-modal')?.classList.add('hidden');
        };

                window.openRedemptionDetailModal = function (redemptionId) {
            const r = redemptions.find(item => item.id === redemptionId);
            if (!r) return;

            const modal = document.getElementById('item-detail-modal');
            const header = document.getElementById('detail-modal-header');
            const body = document.getElementById('detail-modal-body');
            if (!modal || !header || !body) return;

            const isDirect = (r.deliveryMethod || '').includes('Nhận trực tiếp');
            header.textContent = '📦 Chi Tiết Thông Tin Người Đổi Quà';
            body.innerHTML = `
                <div class="p-4 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1.5 text-xs sm:text-sm">
                    <p class="font-extrabold text-[#476038] text-base">🎁 ${escapeHTML(r.giftTitle || '')}</p>
                    <p class="text-[#6F4E37]">Số Carrot đã đổi: <strong class="text-[#FFA239]">${r.cost || 0} 🥕</strong></p>
                    <p class="text-[11px] text-[#808080]">Thời gian đổi: ${formatDateTimeVN(r.createdAtMs)}</p>
                </div>
                <div class="p-4 rounded-2xl bg-white border border-[#476038]/30 space-y-2.5 text-xs sm:text-sm">
                    <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#808080]/15">
                        <span class="text-[#6F4E37] font-semibold">Họ và tên người nhận:</span>
                        <span class="font-extrabold text-[#476038] text-right">${escapeHTML(r.receiverName || 'Chưa cung cấp')}</span>
                    </div>
                    <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#808080]/15">
                        <span class="text-[#6F4E37] font-semibold">Thông tin liên hệ:</span>
                        <span class="font-extrabold text-[#476038] text-right break-all">${escapeHTML(r.receiverContact || 'Chưa cung cấp')}</span>
                    </div>
                    <div class="flex items-start justify-between gap-2 pb-2 border-b border-[#808080]/15">
                        <span class="text-[#6F4E37] font-semibold">Hình thức nhận hàng:</span>
                        <span class="font-extrabold text-[#476038] text-right">${escapeHTML(r.deliveryMethod || 'Ship')}</span>
                    </div>
                    ${!isDirect && r.receiverAddress ? `
                        <div class="space-y-1 pt-0.5">
                            <span class="text-[#6F4E37] font-semibold block">Địa chỉ giao hàng:</span>
                            <p class="p-2.5 rounded-xl bg-[#FFFDF7] border border-[#FFA239]/50 font-bold text-[#476038] leading-relaxed">${escapeHTML(r.receiverAddress)}</p>
                        </div>
                    ` : `
                        <p class="text-[11px] font-semibold text-[#808000]">✨ Người nhận chọn nhận trực tiếp — hãy liên hệ qua SĐT/Zalo/FB ở trên để hẹn trao quà nhé!</p>
                    `}
                </div>
                <div class="pt-2 flex flex-wrap items-center justify-end gap-2">
                    <button type="button" onclick="copyTextWithToast('${escapeHTML((r.receiverContact || '').replace(/'/g, ''))}', 'Đã sao chép thông tin liên hệ!')"
                            class="px-4 py-2.5 rounded-xl bg-[#476038] text-white font-bold text-xs cursor-pointer">
                        📋 Copy liên hệ
                    </button>
                    <button type="button" onclick="closeItemDetailModal()"
                            class="px-4 py-2.5 rounded-xl bg-white border border-[#808080]/40 text-[#6F4E37] font-bold text-xs cursor-pointer">
                        Đóng
                    </button>
                </div>
            `;
            modal.classList.remove('hidden');
        };

        window.openAdminReviewModal = function (type, id) {
            if (!isTeamAdmin()) return;
            const modal = document.getElementById('admin-review-modal');
            const titleEl = document.getElementById('admin-review-title');
            const bodyEl = document.getElementById('admin-review-body');
            if (!modal || !titleEl || !bodyEl) return;

            if (type === 'PROOF') {
                const p = voteProofs.find(item => item.id === id);
                if (!p) return;
                const defaultWater = Number(p.waterEarned || p.rawPoints || (Number(p.points || 0) * 3) || 0);
                const imagesArr = Array.isArray(p.proofImages) && p.proofImages.length > 0
                    ? p.proofImages
                    : [p.proofImage || p.driveLink || ''].filter(Boolean);

                titleEl.textContent = `Duyệt Minh Chứng Vote (${imagesArr.length} ảnh) • ${p.username}`;
                bodyEl.innerHTML = `
                    <div class="p-3.5 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1 text-xs">
                        <p><strong>Người gửi:</strong> ${escapeHTML(p.username)}</p>
                        <p><strong>Email ví:</strong> ${escapeHTML(p.userEmail || 'Không có')}</p>
                        <p><strong>Số điểm khai báo:</strong> ${p.rawPoints || (Number(p.points || 0) * 3) || 0} điểm</p>
                    </div>
                    <div class="p-3.5 rounded-2xl bg-[#E0F2FE] border border-[#38BDF8] space-y-1.5">
                        <label class="block text-xs font-extrabold text-[#476038]">
                            💧 Số Giọt nước sẽ cộng khi duyệt (Admin có thể sửa trực tiếp):
                        </label>
                        <input type="number" id="admin-custom-water-input" min="0" value="${defaultWater}"
                               class="w-full px-3.5 py-2 rounded-xl bg-white border border-[#38BDF8] text-sm font-extrabold text-[#476038]">
                        <p class="text-[11px] text-[#6F4E37]">Gợi ý: 1 lượt vote = 3 điểm = 3 Giọt nước 💧.</p>
                    </div>
                            ${buildImageCarouselHTML(imagesArr, `Minh chứng vote ${p.username}`, 'admin-proof-carousel')}
                    <div class="pt-2 flex justify-end gap-2">
                        <button onclick="deleteVoteProof('${p.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer">
                            Xóa phiếu
                        </button>
                        <button onclick="rejectSubmission('vote_proofs', '${p.id}', 'minh chứng vote'); closeAdminReviewModal();"
        class="px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
    Từ chối
</button>
                        <button onclick="approveVoteProof('${p.id}', document.getElementById('admin-custom-water-input').value); closeAdminReviewModal();"
                                class="px-5 py-2.5 rounded-xl bg-[#808000] text-white font-bold text-xs shadow cursor-pointer">
                            ✅ Xác Nhận Duyệt & Cộng Giọt Nước
                        </button>
                    </div>
                `;
            } else if (type === 'QUEST') {
                const q = socialQuests.find(item => item.id === id);
                if (!q) return;
                const defaultWater = Number(q.approvedWater || q.expectedWater || (q.platform === 'TikTok' ? 2 : 1));
                titleEl.textContent = `Duyệt Nhiệm Vụ Đăng Bài • ${q.displayName}`;
                bodyEl.innerHTML = `
                    <div class="p-3.5 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1 text-xs">
                        <p><strong>Người gửi:</strong> ${escapeHTML(q.displayName)} (${escapeHTML(q.email || '')})</p>
                        <p><strong>Link / Ghi chú:</strong> ${escapeHTML(q.linkOrNote || '')}</p>
                    </div>
                    <div class="p-3.5 rounded-2xl bg-[#E0F2FE] border border-[#38BDF8] space-y-1">
                        <label class="block text-xs font-extrabold text-[#476038]">💧 Số Giọt nước cộng khi duyệt:</label>
                        <input type="number" id="admin-custom-quest-water" min="0" max="5" value="${defaultWater}"
                               class="w-full px-3.5 py-2 rounded-xl bg-white border border-[#38BDF8] text-sm font-extrabold text-[#476038]">
                    </div>
                    ${q.linkOrNote ? `<a href="${escapeHTML(q.linkOrNote)}" target="_blank" rel="noopener noreferrer" class="block w-full py-2.5 text-center rounded-xl carrot-btn-gradient text-white text-xs font-bold shadow">🔗 Mở kiểm tra bài đăng ${escapeHTML(q.platform || '')} ↗</a>` : ''}
                    <div class="pt-2 flex justify-end gap-2">
                        <button onclick="deleteSocialQuest('${q.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer">
                            Xóa
                        </button>
                        <button onclick="rejectSubmission('social_quests', '${q.id}', 'bài đăng truyền thông'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
                            Từ chối
                        </button>
                        <button onclick="approveSocialQuest('${q.id}', document.getElementById('admin-custom-quest-water').value); closeAdminReviewModal();"
                                class="px-5 py-2.5 rounded-xl bg-[#808000] text-white font-bold text-xs shadow cursor-pointer">
                            ✅ Xác Nhận Duyệt (+Giọt)
                        </button>
                    </div>
                `;
            } else if (type === 'DONOR') {
                const d = donors.find(item => item.id === id);
                if (!d) return;
                const audit = donationAuditLogs.find(a => a.donorDocId === id) || {};
                const defaultCarrots = Math.floor(Math.max(0, Number(audit.amount || 0)) / 50000);
                const imagesArr = Array.isArray(audit.proofImages) && audit.proofImages.length > 0
                    ? audit.proofImages
                    : [audit.proof || ''].filter(Boolean);

                titleEl.textContent = `Đối Soát Sao Kê (${imagesArr.length} ảnh) • ${d.name}`;
                bodyEl.innerHTML = `
                    <div class="p-3.5 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1 text-xs">
                        <p><strong>Tên Bảng Tri Ân:</strong> ${escapeHTML(d.name)}</p>
                        <p><strong>Lời nhắn:</strong> “${escapeHTML(d.note)}”</p>
                        <p><strong>Số tiền (bảo mật):</strong> <span class="text-sm font-extrabold text-[#476038]">${Number(audit.amount || 0).toLocaleString('vi-VN')} VNĐ</span></p>
                        <p><strong>Email nhận Carrot (bảo mật):</strong> ${escapeHTML(audit.email || 'Không nhập (chỉ vinh danh)')}</p>
                    </div>
                    <div class="p-3.5 rounded-2xl bg-[#FFF0BE] border border-[#FFA239] space-y-1">
                        <label class="block text-xs font-extrabold text-[#476038]">🥕 Số Carrot sẽ cộng khi duyệt (Admin có thể sửa trực tiếp):</label>
                        <input type="number" id="admin-custom-donor-carrots" min="0" value="${defaultCarrots}"
                               class="w-full px-3.5 py-2 rounded-xl bg-white border border-[#FFA239] text-sm font-extrabold text-[#476038]">
                        <p class="text-[11px] text-[#6F4E37]">Gợi ý mặc định: 50.000đ = 1 🥕 (chỉ cộng nếu người gửi có nhập Email).</p>
                    </div>
                        ${buildImageCarouselHTML(imagesArr, `Sao kê ${d.name}`, 'admin-donor-carousel')}
                    <div class="pt-2 flex justify-end gap-2">
                        <button onclick="deleteDonor('${d.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer">
                            Xóa
                        </button>
                        <button onclick="rejectSubmission('donors', '${d.id}', 'minh chứng donate'); closeAdminReviewModal();"
        class="px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
    Từ chối
</button>
                        <button onclick="approveDonor('${d.id}', document.getElementById('admin-custom-donor-carrots').value); closeAdminReviewModal();"
                                class="px-5 py-2.5 rounded-xl bg-[#808000] text-white font-bold text-xs shadow cursor-pointer">
                            ✅ Duyệt Lên Bảng Tri Ân & Cộng Carrot
                        </button>
                    </div>
                `;
            } else if (type === 'GIFT') {
                const g = giftItems.find(item => item.id === id);
                if (!g) return;
                titleEl.textContent = `Duyệt Quà Đóng Góp • ${g.title}`;
                bodyEl.innerHTML = `
                    <div class="p-3.5 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1 text-xs">
                        <p><strong>Tên quà:</strong> ${escapeHTML(g.title)}</p>
                        <p><strong>Mức đổi & Số lượng:</strong> ${g.cost} 🥕 • ${g.stock} suất</p>
                        <p><strong>Hình thức ship:</strong> ${escapeHTML(g.shipping || '')}</p>
                        <p><strong>Liên hệ người đóng góp (bảo mật):</strong> <strong class="text-[#476038]">${escapeHTML(g.contactInfo || 'Chưa nhập')}</strong></p>
                        <p><strong>Mô tả:</strong> ${escapeHTML(g.desc)}</p>
                        ${g.note ? `<p><strong>Ghi chú thêm:</strong> ${escapeHTML(g.note)}</p>` : ''}
                    </div>
                    ${buildImageCarouselHTML(Array.isArray(g.images) && g.images.length > 0 ? g.images : [g.image], g.title, 'admin-gift-carousel')}
                    <div class="pt-2 flex justify-end gap-2">
                        <button onclick="openEditGiftModal('${g.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-[#476038] text-white font-bold text-xs cursor-pointer">
                            Sửa
                        </button>
                        <button onclick="deleteGiftItem('${g.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer">
                            Xóa
                        </button>
                        <button onclick="rejectSubmission('gifts', '${g.id}', 'phần quà đóng góp'); closeAdminReviewModal();"
        class="px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
    Từ chối
</button>
                        <button onclick="approveGiftItem('${g.id}'); closeAdminReviewModal();"
                                class="px-5 py-2.5 rounded-xl bg-[#808000] text-white font-bold text-xs shadow cursor-pointer">
                            ✅ Duyệt Lên Gian Hàng
                        </button>
                    </div>
                `;
            } else if (type === 'POST') {
                const p = communityPosts.find(item => item.id === id);
                if (!p) return;
                titleEl.textContent = `Duyệt Bài Bảng Tin • ${p.title}`;
                bodyEl.innerHTML = `
                    <div class="p-3.5 rounded-2xl bg-[#FFEDB9] border border-[#FFA239] space-y-1 text-xs">
                        <p><strong>Tiêu đề:</strong> ${escapeHTML(p.title)}</p>
                        <p><strong>Tổ chức:</strong> ${escapeHTML(p.author)} • <strong>Thời gian:</strong> ${escapeHTML(p.startTime || '')} → ${escapeHTML(p.endTime || '')}</p>
                        <p><strong>Nội dung:</strong> ${escapeHTML(p.desc)}</p>
                    </div>
${buildImageCarouselHTML(Array.isArray(p.images) && p.images.length > 0 ? p.images : (p.image ? [p.image] : []), p.title, 'admin-post-carousel')}                    <div class="pt-2 flex justify-end gap-2">
                        <button onclick="openEditPostModal('${p.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-[#476038] text-white font-bold text-xs cursor-pointer">
                            Sửa
                        </button>
                        <button onclick="deleteCommunityPost('${p.id}'); closeAdminReviewModal();"
                                class="px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer">
                            Xóa
                        </button>
                        <button onclick="rejectSubmission('posts', '${p.id}', 'bài đăng Bảng tin'); closeAdminReviewModal();"
        class="px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">
    Từ chối
</button>
                        <button onclick="approveCommunityPost('${p.id}'); closeAdminReviewModal();"
                                class="px-5 py-2.5 rounded-xl bg-[#808000] text-white font-bold text-xs shadow cursor-pointer">
                            ✅ Duyệt Đăng Công Khai
                        </button>
                    </div>
                `;
            }

            modal.classList.remove('hidden');
            if (type === 'PROOF') startCarouselAutoPlay('admin-proof-carousel', 4000);
            else if (type === 'DONOR') startCarouselAutoPlay('admin-donor-carousel', 4000);
            else if (type === 'GIFT') startCarouselAutoPlay('admin-gift-carousel', 4000);
            else if (type === 'POST') startCarouselAutoPlay('admin-post-carousel', 4000);
        };

        window.closeAdminReviewModal = function () {
            stopActiveCarousel();
            document.getElementById('admin-review-modal')?.classList.add('hidden');
        };

        updateAuthUI();
        updateWaterAndGardenDisplay();
        updateConvertedCarrotPreview();
        lucide.createIcons();
        // Đồng hồ đếm ngược đến 23:59:00 ngày 07/01/2027 (giờ Việt Nam GMT+7)
        (function initHeaderCountdown() {
            const targetTime = new Date('2027-01-07T23:59:59+07:00').getTime();

            function updateCountdown() {
                const dEl = document.getElementById('cd-days');
                const hEl = document.getElementById('cd-hours');
                const mEl = document.getElementById('cd-minutes');
                const sEl = document.getElementById('cd-seconds');
                if (!dEl || !hEl || !mEl || !sEl) return;

                const diff = Math.max(0, targetTime - Date.now());
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);

                dEl.textContent = String(days).padStart(2, '0');
                hEl.textContent = String(hours).padStart(2, '0');
                mEl.textContent = String(minutes).padStart(2, '0');
                sEl.textContent = String(seconds).padStart(2, '0');
            }

            updateCountdown();
            setInterval(updateCountdown, 1000);
        })();
