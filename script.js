// =======================================
// CAMPUSFIND - FIREBASE CONFIGURATION
// =======================================

import { initializeApp } from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    query,
    orderBy,
    doc,
    updateDoc,
    serverTimestamp
} from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

import {
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL
} from
"https://www.gstatic.com/firebasejs/12.6.0/firebase-storage.js";


// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyADW-G4fEUGyv4-YfNpX82sQfpEyVthL6Q",
  authDomain: "campusfind-95059.firebaseapp.com",
  projectId: "campusfind-95059",
  storageBucket: "campusfind-95059.firebasestorage.app",
  messagingSenderId: "580186728254",
  appId: "1:580186728254:web:39835ad186002f0f832e6f",
  measurementId: "G-68THJKTXL7"
};

// INITIALIZE FIREBASE

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

const storage = getStorage(app);


// =======================================
// HTML ELEMENTS
// =======================================

const authModal = document.getElementById("authModal");

const loginOpen = document.getElementById("loginOpen");

const logoutBtn = document.getElementById("logoutBtn");

const closeModal = document.getElementById("closeModal");

const loginTab = document.getElementById("loginTab");

const registerTab = document.getElementById("registerTab");

const authForm = document.getElementById("authForm");

const authName = document.getElementById("authName");

const authEmail = document.getElementById("authEmail");

const authPassword = document.getElementById("authPassword");

const authSubmit = document.getElementById("authSubmit");

const authMessage = document.getElementById("authMessage");

const nameGroup = document.getElementById("nameGroup");

const userDisplay = document.getElementById("userDisplay");

const itemsContainer = document.getElementById("itemsContainer");

const searchInput = document.getElementById("searchInput");

const categoryFilter = document.getElementById("categoryFilter");


// =======================================
// LOGIN AND REGISTRATION
// =======================================

let authMode = "login";

loginOpen.addEventListener("click", () => {

    authMessage.textContent = "";
    authModal.classList.remove("hidden");

});

closeModal.addEventListener("click", () => {

    authModal.classList.add("hidden");

});

authModal.addEventListener("click", (event) => {

    if (event.target === authModal) {
        authModal.classList.add("hidden");
    }

});


function setAuthMode(mode) {

    authMode = mode;

    authMessage.textContent = "";

    if (mode === "login") {

        loginTab.classList.add("active");

        registerTab.classList.remove("active");

        nameGroup.classList.add("hidden");

        authName.required = false;

        authSubmit.textContent = "Login";

    } else {

        registerTab.classList.add("active");

        loginTab.classList.remove("active");

        nameGroup.classList.remove("hidden");

        authName.required = true;

        authSubmit.textContent = "Create Account";

    }

}


loginTab.addEventListener("click", () => {

    setAuthMode("login");

});


registerTab.addEventListener("click", () => {

    setAuthMode("register");

});


function getFriendlyAuthError(error) {

    const code = error && error.code;

    switch (code) {
        case "auth/email-already-in-use":
            return "This email is already registered. Please login instead.";
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
            return "Invalid email or password.";
        case "auth/weak-password":
            return "Password must be at least 6 characters.";
        case "auth/operation-not-allowed":
            return "Email/Password login is not enabled in Firebase Authentication settings.";
        case "auth/unauthorized-domain":
            return "This domain is not authorized in Firebase Authentication settings.";
        case "auth/network-request-failed":
            return "Network error. Please check your internet connection.";
        default:
            return error.message || "Authentication failed. Please try again.";
    }

}


authForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = authEmail.value.trim();

    const password = authPassword.value;

    const name = authName.value.trim();

    authMessage.textContent = "";

    authSubmit.disabled = true;

    try {

        if (authMode === "register") {

            if (!name) {
                throw new Error("Please enter your name.");
            }

            const result = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            await updateProfile(result.user, {
                displayName: name
            });

            userDisplay.textContent = "Welcome, " + name;

            alert("Registration successful!");

        } else {

            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            alert("Login successful!");

        }

        authForm.reset();

        authModal.classList.add("hidden");

    } catch (error) {

        console.error("Auth error:", error);
        authMessage.textContent = getFriendlyAuthError(error);

    } finally {

        authSubmit.disabled = false;

    }

});


// =======================================
// AUTHENTICATION STATUS
// =======================================

onAuthStateChanged(auth, (user) => {

    if (user) {

        loginOpen.classList.add("hidden");

        logoutBtn.classList.remove("hidden");

        userDisplay.textContent =
            "Welcome, " + (user.displayName || "Student");

    } else {

        loginOpen.classList.remove("hidden");

        logoutBtn.classList.add("hidden");

        userDisplay.textContent = "";

    }

    displayItems();

});


logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

        alert("Logged out successfully!");

    } catch (error) {

        alert(error.message);

    }

});


// =======================================
// IMAGE UPLOAD
// =======================================

function validateImage(file) {

    if (!file) {
        return;
    }

    if (!file.type.startsWith("image/")) {
        throw new Error("Please select an image file.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must be smaller than 5 MB.");
    }

}

async function uploadImage(file, itemId) {

    if (!file) {
        return "";
    }

    validateImage(file);

    const imageReference = ref(
        storage,
        `item-images/${auth.currentUser.uid}/${itemId}`
    );

    await uploadBytes(imageReference, file);

    return await getDownloadURL(imageReference);

}


// =======================================
// SUBMIT LOST ITEM
// =======================================

const lostForm = document.getElementById("lostForm");

lostForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {

        alert("Please login before reporting an item.");

        authModal.classList.remove("hidden");

        return;

    }

    const button = lostForm.querySelector("button[type='submit']");

    button.disabled = true;

    button.textContent = "Uploading...";

    try {

        const image = document.getElementById("lostImage").files[0];

        validateImage(image);

        const itemReference = await addDoc(
            collection(db, "items"),
            {
                name: document.getElementById("lostName").value.trim(),

                category: document.getElementById("lostCategory").value,

                location: document.getElementById("lostLocation").value.trim(),

                date: document.getElementById("lostDate").value,

                description: document.getElementById("lostDescription").value.trim(),

                contact: document.getElementById("lostContact").value.trim(),

                type: "Lost",

                status: "Lost",

                imageUrl: "",

                ownerUid: user.uid,

                ownerName: user.displayName || "Student",

                createdAt: serverTimestamp()

            }
        );

        if (image) {

            const imageUrl = await uploadImage(image, itemReference.id);

            await updateDoc(
                doc(db, "items", itemReference.id),
                { imageUrl: imageUrl }
            );

        }

        alert("Lost item successfully uploaded!");

        lostForm.reset();

    } catch (error) {

        alert("Error: " + error.message);

    } finally {

        button.disabled = false;

        button.textContent = "Submit Lost Item";

    }

});


// =======================================
// SUBMIT FOUND ITEM
// =======================================

const foundForm = document.getElementById("foundForm");

foundForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {

        alert("Please login before reporting an item.");

        authModal.classList.remove("hidden");

        return;

    }

    const button = foundForm.querySelector("button[type='submit']");

    button.disabled = true;

    button.textContent = "Uploading...";

    try {

        const image = document.getElementById("foundImage").files[0];

        validateImage(image);

        const itemReference = await addDoc(
            collection(db, "items"),
            {
                name: document.getElementById("foundName").value.trim(),

                category: document.getElementById("foundCategory").value,

                location: document.getElementById("foundLocation").value.trim(),

                date: document.getElementById("foundDate").value,

                description: document.getElementById("foundDescription").value.trim(),

                contact: document.getElementById("foundContact").value.trim(),

                type: "Found",

                status: "Found",

                imageUrl: "",

                ownerUid: user.uid,

                ownerName: user.displayName || "Student",

                createdAt: serverTimestamp()

            }
        );

        if (image) {

            const imageUrl = await uploadImage(image, itemReference.id);

            await updateDoc(
                doc(db, "items", itemReference.id),
                { imageUrl: imageUrl }
            );

        }

        alert("Found item successfully uploaded!");

        foundForm.reset();

    } catch (error) {

        alert("Error: " + error.message);

    } finally {

        button.disabled = false;

        button.textContent = "Submit Found Item";

    }

});


// =======================================
// LOAD SHARED ITEMS FROM FIRESTORE
// =======================================

let allItems = [];

let currentFilter = "All";

const itemsQuery = query(
    collection(db, "items"),
    orderBy("createdAt", "desc")
);


onSnapshot(itemsQuery, (snapshot) => {

    allItems = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
    }));

    displayItems();

}, (error) => {

    console.error("Firestore error:", error);

    itemsContainer.innerHTML =
        `<p class="empty-message">Unable to load items (${error.code || "error"}). Check your Firestore database and security rules.</p>`;

});


// =======================================
// DISPLAY ITEMS
// =======================================

function displayItems() {

    itemsContainer.innerHTML = "";

    const searchText = searchInput.value.toLowerCase();

    const selectedCategory = categoryFilter.value;

    const filteredItems = allItems.filter((item) => {

        const matchesSearch =
            (item.name || "").toLowerCase().includes(searchText) ||
            (item.location || "").toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "All" ||
            item.category === selectedCategory;

        const matchesStatus =
            currentFilter === "All" ||
            (currentFilter === "Returned"
                ? item.status === "Returned"
                : item.type === currentFilter && item.status !== "Returned");

        return matchesSearch && matchesCategory && matchesStatus;

    });


    if (filteredItems.length === 0) {

        itemsContainer.innerHTML =
            `<p class="empty-message">No matching items found.</p>`;

        return;

    }


    filteredItems.forEach((item) => {

        const card = document.createElement("div");

        card.className = "item-card";

        const image = document.createElement("img");

        image.alt = item.name || "Item image";

        image.src = item.imageUrl || "https://placehold.co/600x400?text=No+Image";

        const content = document.createElement("div");

        content.className = "item-content";


        const statusClass =
            item.status === "Returned"
                ? "status-returned"
                : item.type === "Lost"
                    ? "status-lost"
                    : "status-found";


        const status = document.createElement("span");

        status.className = `status ${statusClass}`;

        status.textContent = item.status;


        const title = document.createElement("h3");

        title.textContent = item.name || "Untitled Item";


        const description = document.createElement("p");

        description.textContent = item.description || "";


        const location = document.createElement("p");

        location.textContent = "📍 " + (item.location || "Unknown");


        const category = document.createElement("p");

        category.textContent = "Category: " + (item.category || "Others");


        const date = document.createElement("p");

        date.textContent = "Date: " + (item.date || "N/A");


        const reportedBy = document.createElement("p");

        reportedBy.textContent = "Reported by: " + (item.ownerName || "Student");


        content.append(
            status,
            title,
            description,
            location,
            category,
            date,
            reportedBy
        );


        if (auth.currentUser) {

            const contact = document.createElement("p");

            contact.textContent = "Contact: " + item.contact;

            content.appendChild(contact);

        } else {

            const loginMessage = document.createElement("p");

            loginMessage.textContent = "Login to view contact details.";

            content.appendChild(loginMessage);

        }


        // RETURN BUTTON - ONLY ITEM OWNER

        if (
            auth.currentUser &&
            auth.currentUser.uid === item.ownerUid &&
            item.status !== "Returned"
        ) {

            const returnButton = document.createElement("button");

            returnButton.className = "return-btn";

            returnButton.textContent = "✓ Yes, I received my item";

            returnButton.addEventListener("click", async () => {

                const confirmReturn = confirm(
                    "Have you confirmed that the item has been handed over?"
                );

                if (!confirmReturn) return;

                try {

                    await updateDoc(
                        doc(db, "items", item.id),
                        {
                            status: "Returned",
                            returnedAt: serverTimestamp()
                        }
                    );

                    alert("Item marked as returned!");

                } catch (error) {

                    alert(error.message);

                }

            });

            content.appendChild(returnButton);

        }


        card.append(image, content);

        itemsContainer.appendChild(card);

    });

}


// =======================================
// SEARCH AND FILTER
// =======================================

searchInput.addEventListener("input", displayItems);

categoryFilter.addEventListener("change", displayItems);


document.querySelectorAll(".filter-btn").forEach((button) => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter-btn").forEach((btn) => {

            btn.classList.remove("active");

        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        displayItems();

    });

});


// INITIAL AUTH MODE

setAuthMode("login");