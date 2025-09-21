// In app.js

// 1. SUPABASE SETUP
// Using values from config.js
const SUPABASE_URL = SUPABASE_CONFIG.SUPABASE_URL;
const SUPABASE_KEY = SUPABASE_CONFIG.SUPABASE_KEY;

// Create Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// =============================================
// HELPER FUNCTIONS
// =============================================

function formatTimeLeft(startTime) {
    const now = new Date();
    const start = new Date(startTime);
    const diff = start - now; // Difference in milliseconds

    if (diff <= 0) {
        return "LIVE NOW!";
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    let result = "Starts in: ";
    if (days > 0) result += `${days}d `;
    if (hours > 0) result += `${hours}h `;
    if (minutes > 0) result += `${minutes}m `;
    result += `${seconds}s`;

    return result;
}

// Check if we're already logged in
document.addEventListener('DOMContentLoaded', async () => {
    const { data, error } = await supabase.auth.getSession();
    const session = data.session;
    const currentPath = window.location.pathname;

    // Helper function to check if we are on a public-facing page
    const isPublicPage = currentPath.endsWith('login.html') || currentPath.endsWith('signup.html') || currentPath.endsWith('admin-login.html');
    
    // Helper function to check if we are on the main user homepage
    const isHomePage = currentPath === '/' || currentPath.endsWith('index.html');

    // If the user is NOT logged in and is trying to access a protected page
    if (!session && !isPublicPage) {
        console.log('No session found, redirecting to login.');
        window.location.href = 'login.html';
        return;
    }

    // If the user IS logged in and is trying to access a public page (like login/signup)
    if (session && isPublicPage) {
        console.log('Session found, redirecting to home page.');
        window.location.href = 'index.html'; // Redirect to the home page
        return;
    }
    
    // Specifically handle the redirect from profile.html to / if they are already there
    if (session && currentPath.endsWith('profile.html')) {
        // This is fine, let them stay. You could redirect to '/' if you prefer.
    }
});

// 2. ELEMENT GRABBERS
const signupForm = document.querySelector('#signup-form');
const loginForm = document.querySelector('#login-form');
const logoutButton = document.querySelector('#logout-button');

// 3. EVENT LISTENERS

// Sign Up Logic
if (signupForm) {
    const signupSpinner = document.querySelector('#signup-spinner');
    const debugInfo = document.querySelector('#debug-info');
    
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Prevents the browser from reloading

        // Show loading spinner
        signupSpinner.classList.add('visible');
        
        // Get user input
        const fullName = document.querySelector('#full-name').value;
        const phone = document.querySelector('#phone').value;
        const age = document.querySelector('#age').value;
        const email = document.querySelector('#email').value;
        const password = document.querySelector('#password').value;

        try {
            // Sign up the user in Supabase Auth
            console.log('Attempting signup with:', { email, fullName, phone, age });
            debugInfo.innerHTML = `Attempting signup: ${email}, ${fullName}, Age: ${age}`;
            
            const { data, error } = await supabase.auth.signUp({
                email: email,
                password: password,
                options: {
                    // Store extra data in the user's metadata
                    data: {
                        full_name: fullName,
                        phone: phone,
                        age: parseInt(age),
                    }
                }
            });
            
            console.log('Signup response:', { data, error });
            debugInfo.innerHTML += '<br>Signup response received.';

            if (error) {
                debugInfo.innerHTML += '<br>Error: ' + error.message;
                if (error.message.includes("User already registered")) {
                    alert('This email is already in use. Please try logging in.');
                } else {
                    alert('Error signing up: ' + error.message);
                }
                signupSpinner.classList.remove('visible');
            } else {
                // Check the response to see if this is a new user or a confirmation email re-sent to an existing user.
                if (data.user && data.user.identities && data.user.identities.length === 0) {
                    // This case means the email exists, and Supabase is re-sending the confirmation email.
                    debugInfo.innerHTML += '<br>Email already exists. Confirmation re-sent.';
                    alert('This email is already registered. If you haven\'t confirmed your account, please check your email for the verification link.');
                    // Stay on the signup page or redirect to login
                    signupSpinner.classList.remove('visible');
                    window.location.href = "login.html";
                } else {
                    // This is a genuinely new user. The trigger will handle profile creation.
                    debugInfo.innerHTML += '<br>Account created! Redirecting...';
                    alert('Sign up successful! Please check your email for a verification link.');
                    window.location.href = "login.html";
                }
            }
        } catch (err) {
            console.error('Signup exception:', err);
            debugInfo.innerHTML += '<br>Exception: ' + err.message;
            alert('An unexpected error occurred during signup.');
            signupSpinner.classList.remove('visible');
        }
    });
}

// Login Logic
if (loginForm) {
    const loginSpinner = document.querySelector('#login-spinner');
    const debugInfo = document.querySelector('#debug-info');
    
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Show loading spinner
        loginSpinner.classList.add('visible');
        
        // Get user input
        const email = document.querySelector('#email').value;
        const password = document.querySelector('#password').value;

        try {
            // Sign in the user
            console.log('Attempting login with:', { email });
            debugInfo.innerHTML = 'Attempting login with: ' + email;
            
            const { data, error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password,
            });
            
            console.log('Login response:', { data, error });
            
            if (error) {
                debugInfo.innerHTML += '<br>Error: ' + error.message;
                alert('Error logging in: ' + error.message);
                loginSpinner.classList.remove('visible');
            } else {
                debugInfo.innerHTML += '<br>Login successful! Redirecting...';
                // CORRECT: Redirect to the home page (auction list) on successful login
                window.location.href = "index.html";
            }
        } catch (err) {
            console.error('Login exception:', err);
            debugInfo.innerHTML += '<br>Exception: ' + err.message;
            alert('An unexpected error occurred during login.');
            loginSpinner.classList.remove('visible');
        }
    });
}

// Logout Logic
if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            alert('Error logging out: ' + error.message);
        } else {
            // Check if we're on the admin dashboard
            if (window.location.pathname.endsWith('dashboard.html')) {
                window.location.href = "admin-login.html";
            } else {
                // Redirect to the login page on successful logout
                window.location.href = "login.html";
            }
        }
    });
}

// =============================================
// PHASE 2 & 3: ADMIN DASHBOARD LOGIC
// =============================================

// 1. ADMIN LOGIN LOGIC
const adminLoginForm = document.querySelector('#admin-login-form');

if (adminLoginForm) {
    const loginSpinner = document.querySelector('#login-spinner');
    
    adminLoginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Show loading spinner
        if (loginSpinner) loginSpinner.classList.add('visible');
        
        const email = document.querySelector('#email').value;
        const password = document.querySelector('#password').value;

        try {
            // Step 1: Try to log the user in
            const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (loginError) {
                alert('Login failed: ' + loginError.message);
                if (loginSpinner) loginSpinner.classList.remove('visible');
                return;
            }

            // Step 2: Check if the logged-in user is an admin
            const { data: profile, error: profileError } = await supabase
                .from('users')
                .select('is_admin')
                .eq('id', loginData.user.id)
                .single();

            if (profileError || !profile || !profile.is_admin) {
                // If they are not an admin, log them out immediately for security
                await supabase.auth.signOut();
                alert('Access Denied. You are not an administrator.');
                if (loginSpinner) loginSpinner.classList.remove('visible');
            } else {
                // If they are an admin, redirect to the dashboard
                window.location.href = 'dashboard.html';
            }
        } catch (err) {
            console.error('Admin login error:', err);
            alert('An unexpected error occurred during login.');
            if (loginSpinner) loginSpinner.classList.remove('visible');
        }
    });
}

// 2. DASHBOARD PAGE LOGIC
if (window.location.pathname.endsWith("dashboard.html")) {
    // === Tab Handling ===
    const tabs = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${tab.dataset.tab}-tab`) {
                    content.classList.add('active');
                }
            });
        });
    });

    // === User Management Logic ===
    const userListContainer = document.querySelector('#user-list-container');
    const modal = document.getElementById('edit-user-modal');
    const closeModalButton = document.querySelector('.close-button');
    const editUserForm = document.getElementById('edit-user-form');

    // Function to open the modal with user data
    const openEditModal = (user) => {
        document.getElementById('edit-user-id').value = user.id;
        document.getElementById('edit-full-name').value = user.full_name || '';
        document.getElementById('edit-phone').value = user.phone || '';
        document.getElementById('edit-age').value = user.age || '';
        document.getElementById('edit-virtual-funds').value = user.virtual_funds || '0';
        modal.style.display = 'block';
    };

    // Function to close the modal
    const closeEditModal = () => {
        modal.style.display = 'none';
    };
    
    closeModalButton.onclick = closeEditModal;
    window.onclick = (event) => {
        if (event.target == modal) {
            closeEditModal();
        }
    };

    // Handle the form submission
    editUserForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userId = document.getElementById('edit-user-id').value;
        
        const updatedData = {
            full_name: document.getElementById('edit-full-name').value,
            phone: document.getElementById('edit-phone').value,
            age: parseInt(document.getElementById('edit-age').value),
            virtual_funds: parseFloat(document.getElementById('edit-virtual-funds').value)
        };

        const { error } = await supabase
            .from('users')
            .update(updatedData)
            .eq('id', userId);

        if (error) {
            alert('Error updating user: ' + error.message);
        } else {
            alert('User updated successfully!');
            closeEditModal();
            fetchAllUsers(); // Refresh the user list
        }
    });
    
    // Function to fetch and display all users
    const fetchAllUsers = async () => {
        try {
            // Admin verification (this part is the same)
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                window.location.href = 'admin-login.html';
                return;
            }
            const { data: profile, error: profileError } = await supabase
                .from('users')
                .select('is_admin')
                .eq('id', user.id)
                .single();
                
            if (profileError || !profile || !profile.is_admin) {
                alert('Access Denied. Redirecting to login.');
                window.location.href = 'admin-login.html';
                return;
            }

            // Fetch all users with their IDs and the new unique_id
            const { data: users, error: usersError } = await supabase
                .from('users')
                .select('id, unique_id, full_name, phone, age, virtual_funds, created_at') // <-- Added 'unique_id'
                .order('unique_id', { ascending: true }); // Order by the new ID
            
            if (usersError) throw usersError;

            // Build the HTML table with an Edit button and the new ID column
            let tableHTML = `
                <table>
                    <thead>
                        <tr>
                            <th>User ID</th>
                            <th>Full Name</th>
                            <th>Phone</th>
                            <th>Age</th>
                            <th>Virtual Funds</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
            
            if (users && users.length > 0) {
                users.forEach(user => {
                    tableHTML += `
                        <tr>
                            <td><strong>${user.unique_id}</strong></td>
                            <td>${user.full_name || 'N/A'}</td>
                            <td>${user.phone || 'N/A'}</td>
                            <td>${user.age || 'N/A'}</td>
                            <td>TND ${user.virtual_funds || '0'}</td>
                            <td><button class="edit-btn" data-user-id="${user.id}">Edit</button></td>
                        </tr>
                    `;
                });
            } else {
                tableHTML += `
                    <tr>
                        <td colspan="6" style="text-align: center;">No users found</td>
                    </tr>
                `;
            }

            tableHTML += '</tbody></table>';
            userListContainer.innerHTML = tableHTML;

            // Add event listeners to the new "Edit" buttons
            document.querySelectorAll('.edit-btn').forEach(button => {
                button.addEventListener('click', (e) => {
                    const userId = e.target.getAttribute('data-user-id');
                    const userToEdit = users.find(u => u.id === userId);
                    if (userToEdit) {
                        openEditModal(userToEdit);
                    }
                });
            });

        } catch (err) {
            console.error('Error fetching users:', err);
            userListContainer.innerHTML = `<p>Error loading users: ${err.message}</p>`;
        }
    };

    // === Auction Management Logic ===
    const createAuctionForm = document.getElementById('create-auction-form');
    const auctionListContainer = document.getElementById('auction-list-container');
    const editAuctionModal = document.getElementById('edit-auction-modal');
    const manageAccessModal = document.getElementById('manage-access-modal');

    // --- Edit Auction Modal ---
    const openEditAuctionModal = (auction) => {
        // Populate and show the edit auction modal
        document.getElementById('edit-auction-id').value = auction.id;
        document.getElementById('edit-auction-title').value = auction.title;
        document.getElementById('edit-auction-image').value = auction.image_url || '';
        document.getElementById('edit-start-price').value = auction.starting_price;
        document.getElementById('edit-min-increment').value = auction.minimum_increment;
        
        // NEW: Populate date and duration fields
        // We need to format the ISO date string to be compatible with the datetime-local input
        const startTime = new Date(auction.start_time);
        // Adjust for timezone offset to display correctly in the user's local time
        const timezoneOffset = startTime.getTimezoneOffset() * 60000;
        const localStartTime = new Date(startTime - timezoneOffset);
        document.getElementById('edit-start-time').value = localStartTime.toISOString().slice(0, 16);
        
        document.getElementById('edit-duration').value = auction.duration_seconds / 60;

        editAuctionModal.style.display = 'block';
    };

    editAuctionModal.querySelector('.close-button').onclick = () => editAuctionModal.style.display = 'none';

    document.getElementById('edit-auction-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const auctionId = document.getElementById('edit-auction-id').value;
        
        const durationMinutes = parseInt(document.getElementById('edit-duration').value);

        // Get all the updated data from the form
        const updatedData = {
            title: document.getElementById('edit-auction-title').value,
            image_url: document.getElementById('edit-auction-image').value,
            starting_price: parseFloat(document.getElementById('edit-start-price').value),
            minimum_increment: parseFloat(document.getElementById('edit-min-increment').value),
            start_time: new Date(document.getElementById('edit-start-time').value).toISOString(),
            duration_seconds: durationMinutes * 60
        };

        const { error } = await supabase.from('auctions').update(updatedData).eq('id', auctionId);
        
        if (error) {
            alert('Error updating auction: ' + error.message);
        } else {
            alert('Auction updated successfully!');
            editAuctionModal.style.display = 'none';
            fetchAuctions(); // Refresh the auction list to show changes
        }
    });

    // --- Manage Access Modal ---
    const openManageAccessModal = async (auction) => {
        document.getElementById('access-auction-title').textContent = auction.title;
        document.getElementById('access-auction-id').value = auction.id;
        const userListDiv = document.getElementById('users-with-access-list');
        userListDiv.innerHTML = 'Loading...';
        manageAccessModal.style.display = 'block';

        // Fetch users who currently have access
        const { data, error } = await supabase
            .from('auction_access')
            .select('users(unique_id, full_name)')
            .eq('auction_id', auction.id);

        if (error) {
            userListDiv.innerHTML = '<p>Error loading users.</p>';
            return;
        }
        if (data.length === 0) {
            userListDiv.innerHTML = '<p>No users currently have access.</p>';
            return;
        }

        let userHtml = '<ul>';
        data.forEach(item => {
            userHtml += `<li>${item.users.full_name} (ID: ${item.users.unique_id})</li>`;
        });
        userHtml += '</ul>';
        userListDiv.innerHTML = userHtml;
    };
    manageAccessModal.querySelector('.close-button').onclick = () => manageAccessModal.style.display = 'none';

    document.getElementById('grant-access-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const auctionId = document.getElementById('access-auction-id').value;
        const uniqueIds = document.getElementById('grant-user-ids').value.split(',')
            .map(id => parseInt(id.trim())).filter(id => !isNaN(id));

        if (uniqueIds.length === 0) return;

        // Find the real UUIDs for the given unique_ids
        const { data: usersToGrant, error: findError } = await supabase
            .from('users').select('id').in('unique_id', uniqueIds);

        if (findError || usersToGrant.length === 0) {
            alert('Could not find users for the provided IDs.');
            return;
        }

        const accessRecords = usersToGrant.map(user => ({ user_id: user.id, auction_id: auctionId }));
        const { error: grantError } = await supabase.from('auction_access').insert(accessRecords);

        if (grantError) {
            alert('Error granting access: ' + grantError.message);
        } else {
            alert('Access granted successfully!');
            document.getElementById('grant-user-ids').value = '';
            // Refresh the list inside the modal
            const tempAuction = { id: auctionId, title: document.getElementById('access-auction-title').textContent };
            openManageAccessModal(tempAuction);
        }
    });


    // --- Main Auction Functions (Create and Fetch) ---
    createAuctionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // --- Step 1: Gather Auction Data from Form ---
        const startTimeValue = document.getElementById('start-time').value;
        const durationMinutes = parseInt(document.getElementById('duration').value);
        const startingPrice = parseFloat(document.getElementById('start-price').value);

        const auctionData = {
            title: document.getElementById('auction-title').value,
            image_url: document.getElementById('auction-image-url').value,
            starting_price: startingPrice,
            current_price: startingPrice,
            minimum_increment: parseFloat(document.getElementById('min-increment').value),
            start_time: new Date(startTimeValue).toISOString(),
            duration_seconds: durationMinutes * 60,
            status: 'waiting'
        };
        
        // Get the user-friendly IDs from the input
        const userAccessUniqueIds = document.getElementById('user-access').value
            .split(',')
            .map(id => parseInt(id.trim())) // Convert to numbers
            .filter(id => !isNaN(id)); // Filter out any invalid entries

        try {
            // --- Step 2: Create the Auction ---
            const { data: newAuction, error: auctionError } = await supabase
                .from('auctions')
                .insert(auctionData)
                .select()
                .single();
            
            if (auctionError) throw auctionError;

            // --- Step 3: Grant Access to Users (if any are specified) ---
            if (userAccessUniqueIds.length > 0) {
                
                // Find the real UUIDs for the given unique_ids
                const { data: usersToGrant, error: usersError } = await supabase
                    .from('users')
                    .select('id') // We only need their real UUID
                    .in('unique_id', userAccessUniqueIds);

                if (usersError) {
                    // If we can't find the users, the auction is still created, but we warn the admin.
                    alert('Auction created, but could not find users to grant access: ' + usersError.message);
                } else if (usersToGrant && usersToGrant.length > 0) {
                    
                    // Prepare the records for the auction_access table
                    const accessRecords = usersToGrant.map(user => ({
                        user_id: user.id, // The real UUID
                        auction_id: newAuction.id
                    }));

                    // Insert the access records
                    const { error: accessError } = await supabase
                        .from('auction_access')
                        .insert(accessRecords);
                    
                    if (accessError) {
                        alert('Auction created, but failed to grant user access: ' + accessError.message);
                    } else {
                        alert(`Auction created successfully and access granted to ${usersToGrant.length} user(s)!`);
                    }
                } else {
                    alert('Auction created, but no users were found with the provided IDs.');
                }
            } else {
                alert('Auction created successfully!');
            }
            
            createAuctionForm.reset();
            fetchAuctions(); // Refresh the auction list

        } catch (err) {
            console.error('Error creating auction:', err);
            alert('An unexpected error occurred: ' + err.message);
        }
    });
    
    // Function to fetch and display existing auctions
    const fetchAuctions = async () => {
        const { data: auctions, error } = await supabase
            .from('auctions').select('*').order('created_at', { ascending: false });
        
        if (error) {
            auctionListContainer.innerHTML = `<p>Error fetching auctions: ${error.message}</p>`;
            return;
        }

        if (!auctions || auctions.length === 0) {
            auctionListContainer.innerHTML = '<p>No auctions found. Create your first auction above!</p>';
            return;
        }

        // UPDATED TABLE HEADER
        let tableHTML = `
            <table>
                <thead><tr><th>Title</th><th>Status</th><th>Start Price (TND)</th><th>Actions</th></tr></thead>
                <tbody>
        `;
        auctions.forEach(auction => {
            // ADDED THE DELETE BUTTON HERE
            tableHTML += `
                <tr>
                    <td>${auction.title}</td>
                    <td>${auction.status}</td>
                    <td>${auction.starting_price}</td>
                    <td>
                        <button class="edit-btn action-btn" data-auction-id="${auction.id}">Edit</button>
                        <button class="access-btn action-btn" data-auction-id="${auction.id}">Manage Access</button>
                        <button class="delete-btn action-btn" data-auction-id="${auction.id}">Delete</button>
                    </td>
                </tr>
            `;
        });
        tableHTML += '</tbody></table>';
        auctionListContainer.innerHTML = tableHTML;

        // --- UPDATED EVENT LISTENERS ---

        // Add event listeners for the "Edit" buttons
        document.querySelectorAll('.edit-btn[data-auction-id]').forEach(button => {
            button.addEventListener('click', () => {
                const auctionId = button.dataset.auctionId;
                const auction = auctions.find(a => a.id == auctionId);
                if (auction) openEditAuctionModal(auction);
            });
        });

        // Add event listeners for the "Manage Access" buttons
        document.querySelectorAll('.access-btn').forEach(button => {
            button.addEventListener('click', () => {
                const auctionId = button.dataset.auctionId;
                const auction = auctions.find(a => a.id == auctionId);
                if (auction) openManageAccessModal(auction);
            });
        });

        // NEW: Add event listeners for the "Delete" buttons
        document.querySelectorAll('.delete-btn[data-auction-id]').forEach(button => {
            button.addEventListener('click', async (e) => {
                const auctionId = e.target.dataset.auctionId;
                const auction = auctions.find(a => a.id == auctionId);
                
                // Safety Confirmation Step
                const isConfirmed = confirm(`Are you sure you want to delete the auction "${auction.title}"? This action cannot be undone.`);

                if (isConfirmed) {
                    // Delete all access records for this auction first
                    const { error: accessError } = await supabase
                        .from('auction_access')
                        .delete()
                        .eq('auction_id', auctionId);

                    if (accessError) {
                        alert('Error deleting auction access records: ' + accessError.message);
                        return; // Stop if we can't delete the access records
                    }
                    
                    // Now, delete the auction itself
                    const { error: auctionError } = await supabase
                        .from('auctions')
                        .delete()
                        .eq('id', auctionId);

                    if (auctionError) {
                        alert('Error deleting auction: ' + auctionError.message);
                    } else {
                        alert('Auction deleted successfully.');
                        fetchAuctions(); // Refresh the list
                    }
                }
            });
        });
    };

    // Initial data load for the dashboard
    const initialLoad = async () => {
        // First, verify the current user is an admin
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                window.location.href = 'admin-login.html';
                return;
            }
            const { data: profile } = await supabase.from('users').select('is_admin').eq('id', user.id).single();
            if (!profile || !profile.is_admin) {
                window.location.href = 'admin-login.html';
                return;
            }
            
            // If admin, load data for both tabs
            fetchAllUsers();
            fetchAuctions();
        } catch (err) {
            console.error('Error verifying admin status:', err);
            window.location.href = 'admin-login.html';
        }
    };

    initialLoad();
}

// Profile Page Logic
if (window.location.pathname.endsWith("profile.html")) {
    const fetchUserData = async () => {
        const userNameEl = document.getElementById('user-name');
        const userEmailEl = document.getElementById('user-email');
        const userPhoneEl = document.getElementById('user-phone');
        const userAgeEl = document.getElementById('user-age');
        const userFundsEl = document.getElementById('user-funds');
        
        try {
            // 1. Get the currently logged-in user from Supabase Auth
            const { data: { user }, error: authError } = await supabase.auth.getUser();

            if (authError || !user) {
                console.error('Error fetching user or no user logged in:', authError);
                // If no one is logged in, send them to the login page
                window.location.href = "login.html";
                return;
            }

            // 2. Fetch the user's profile from the 'users' table
            const { data: profile, error: profileError } = await supabase
                .from('users')
                .select('*')
                .eq('id', user.id)
                .single(); // Use .single() to get one object, not an array

            if (profileError) {
                // A 406 error means the profile was not found
                if (profileError.code === 'PGRST116') {
                    console.error('Profile not found for this user.');
                    // Display a helpful message on the page instead of an alert
                    document.querySelector('.profile-info').innerHTML = 
                        '<p>Your profile data could not be found. This might be an old account. Please contact support.</p>';
                } else {
                    console.error('Error fetching profile:', profileError);
                    alert('Could not load your profile data.');
                }
                return;
            }

            // 3. Update the HTML with the user's data
            userNameEl.textContent = profile.full_name || 'Not set';
            userEmailEl.textContent = user.email || 'Not available';
            userPhoneEl.textContent = profile.phone || 'Not set';
            userAgeEl.textContent = profile.age || 'Not set';
            userFundsEl.textContent = profile.virtual_funds || '0';
            
            console.log('Profile loaded successfully:', profile);
        } catch (err) {
            console.error('Exception loading profile:', err);
            alert('An error occurred while loading your profile.');
        }
    };

    // Run the function when the page loads
    fetchUserData();
}

// =============================================
// PHASE 4: USER-FACING AUCTION LIST LOGIC
// =============================================
if (window.location.pathname === '/' || window.location.pathname.endsWith("index.html")) {

    const auctionListContainer = document.getElementById('auction-list-user');
    let auctionInterval;
    let auctionStatusManagerInterval; // NEW: Interval for the status manager

    const updateAllTimers = () => {
        document.querySelectorAll('.auction-card-timer[data-start-time]').forEach(timerEl => {
            const startTime = timerEl.getAttribute('data-start-time');
            timerEl.textContent = formatTimeLeft(startTime);
        });
    };

    // NEW: Function to check and update auction statuses
    const manageAuctionStatuses = async () => {
        console.log('Checking auction statuses...');
        
        // Get all auctions that are 'waiting' and whose start time is in the past
        const { data: auctionsToOpen, error: openError } = await supabase
            .from('auctions')
            .select('id')
            .eq('status', 'waiting')
            .lt('start_time', new Date().toISOString()); // lt = less than (in the past)

        if (openError) {
            console.error('Error fetching waiting auctions:', openError);
            return;
        }

        // If we found any auctions that should be open, update them
        if (auctionsToOpen && auctionsToOpen.length > 0) {
            const idsToUpdate = auctionsToOpen.map(a => a.id);
            console.log('Opening auctions:', idsToUpdate);
            
            const { error: updateError } = await supabase
                .from('auctions')
                .update({ status: 'open' })
                .in('id', idsToUpdate);
            
            if (updateError) {
                console.error('Error updating auctions to open:', updateError);
            }
        }
        
        // You could add similar logic here to automatically end auctions
    };

    const fetchUserAuctions = async () => {
        if (auctionInterval) clearInterval(auctionInterval);

        const { data: auctions, error } = await supabase
            .from('auctions')
            .select('*')
            .order('start_time', { ascending: true });

        if (error) {
            auctionListContainer.innerHTML = '<p>Could not fetch auctions at this time. Please try again later.</p>';
            console.error('Error fetching auctions:', error);
            return;
        }

        if (auctions.length === 0) {
            auctionListContainer.innerHTML = '<p>There are no auctions available at the moment.</p>';
            return;
        }

        let auctionsHTML = '';
        auctions.forEach(auction => {
            const timerText = formatTimeLeft(auction.start_time);
            const statusClass = `status-${auction.status}`;

            auctionsHTML += `
                <div class="auction-card" data-auction-id="${auction.id}">
                    <img src="${auction.image_url || 'https://via.placeholder.com/400x250.png?text=No+Image'}" alt="${auction.title}">
                    <div class="auction-card-content">
                        <h3>${auction.title}</h3>
                        <div class="auction-card-details">
                            <span>Start Price: <strong>${auction.starting_price} TND</strong></span>
                            <span class="auction-status ${statusClass}">${auction.status.toUpperCase()}</span>
                        </div>
                        <div class="auction-card-timer" data-start-time="${auction.start_time}">${timerText}</div>
                    </div>
                </div>
            `;
        });

        auctionListContainer.innerHTML = auctionsHTML;

        document.querySelectorAll('.auction-card').forEach(card => {
            card.addEventListener('click', () => {
                const auctionId = card.dataset.auctionId;
                window.location.href = `auction.html?id=${auctionId}`;
            });
        });

        auctionInterval = setInterval(updateAllTimers, 1000);
    };

    // --- INITIALIZE THE PAGE ---
    fetchUserAuctions(); // Load auctions immediately
    manageAuctionStatuses(); // Check statuses immediately on load
    
    // Set up the manager to run periodically in the background
    if (auctionStatusManagerInterval) clearInterval(auctionStatusManagerInterval);
    auctionStatusManagerInterval = setInterval(manageAuctionStatuses, 10000); // Check every 10 seconds
}

// =============================================
// PHASE 5: LIVE AUCTION ROOM LOGIC
// =============================================
if (window.location.pathname.endsWith("auction.html")) {
    const params = new URLSearchParams(window.location.search);
    const auctionId = params.get('id');
    let auctionTimerInterval;
    let currentUserProfile = {};
    let currentAuctionData = {};
    let userHasAccess = false; // NEW: Flag to track user access

    if (!auctionId) {
        document.body.innerHTML = '<h1>Auction not found.</h1><a href="index.html">Go back to auctions</a>';
    } else {
        // --- Element Grabbers ---
        const noAccessMessage = document.getElementById('no-access-message');
        const auctionTitleHeader = document.getElementById('auction-title-header');
        const auctionTitle = document.getElementById('auction-title');
        const auctionImage = document.getElementById('auction-image');
        const currentPriceEl = document.getElementById('current-price');
        const timeRemainingEl = document.getElementById('time-remaining');
        const userFundsEl = document.getElementById('user-virtual-funds');
        const bidForm = document.getElementById('bid-form');
        const placeBidBtn = document.getElementById('place-bid-btn');
        const bidAmountInput = document.getElementById('bid-amount');
        const nextValidBidEl = document.getElementById('next-valid-bid');
        const bidNoteInput = document.getElementById('bid-note');
        const bidHistoryList = document.getElementById('bid-history-list');

        // --- Core Functions ---
        const updateTimerDisplay = () => {
            if (!currentAuctionData.start_time) return;

            const now = new Date().getTime();
            const endTime = new Date(currentAuctionData.start_time).getTime() + (currentAuctionData.duration_seconds * 1000);
            const timeLeft = endTime - now;

            if (timeLeft <= 0) {
                timeRemainingEl.textContent = 'AUCTION ENDED';
                placeBidBtn.disabled = true;
                placeBidBtn.textContent = 'Auction Ended';
                clearInterval(auctionTimerInterval);
            } else {
                const hours = Math.floor(timeLeft / (1000 * 60 * 60));
                const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
                timeRemainingEl.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        };

        const updateAuctionDetails = (auction) => {
            currentAuctionData = auction;
            auctionTitleHeader.textContent = auction.title;
            auctionTitle.textContent = auction.title;
            auctionImage.src = auction.image_url || 'https://via.placeholder.com/600x400.png?text=No+Image';
            currentPriceEl.textContent = `${auction.current_price} TND`;
            
            const nextBid = auction.current_price + auction.minimum_increment;
            nextValidBidEl.textContent = nextBid;
            bidAmountInput.value = nextBid; // Pre-fill the input with the next valid bid amount
            bidAmountInput.min = nextBid;

            // Final check on the bid button state
            if (auction.status === 'open' && userHasAccess) { // <-- CHECK ACCESS FLAG
                if (currentUserProfile.virtual_funds >= nextBid) {
                    placeBidBtn.disabled = false;
                    placeBidBtn.textContent = 'Place Bid';
                } else {
                    placeBidBtn.disabled = true;
                    placeBidBtn.textContent = 'Insufficient Funds';
                }
                if (!auctionTimerInterval) {
                    auctionTimerInterval = setInterval(updateTimerDisplay, 1000);
                }
            } else {
                placeBidBtn.disabled = true;
                if (auction.status !== 'open') {
                    placeBidBtn.textContent = `Auction ${auction.status.toUpperCase()}`;
                } else {
                    placeBidBtn.textContent = 'Access Denied';
                }
                if(auctionTimerInterval) clearInterval(auctionTimerInterval);
                timeRemainingEl.textContent = `AUCTION ${auction.status.toUpperCase()}`;
            }
        };
        
        // NEW: Upgraded function to fetch bids WITH user names
        const fetchAndRenderBidHistory = async () => {
            const { data: bids, error } = await supabase
                .from('bids')
                .select(`
                    *,
                    users ( full_name )
                `)
                .eq('auction_id', auctionId)
                .order('created_at', { ascending: false });

            if (error) {
                console.error("Error fetching bid history:", error);
                return;
            }

            let historyHTML = '<ul>';
            if (bids.length === 0) {
                historyHTML += '<li>No bids yet.</li>';
            } else {
                bids.forEach(bid => {
                    const bidderName = bid.users ? bid.users.full_name : 'Anonymous';
                    historyHTML += `
                        <li>
                            <span><strong>${bid.bid_amount} TND</strong> by ${bidderName}</span>
                            <small>${new Date(bid.created_at).toLocaleTimeString()}</small>
                            ${bid.bid_note ? `<span class="bid-note">Note: ${bid.bid_note}</span>` : ''}
                        </li>
                    `;
                });
            }
            historyHTML += '</ul>';
            bidHistoryList.innerHTML = historyHTML;
        };

        const fetchInitialData = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if(user) {
                // Fetch user profile
                const { data: profile } = await supabase.from('users').select('*').eq('id', user.id).single();
                currentUserProfile = profile;
                userFundsEl.textContent = profile.virtual_funds || 0;

                // NEW: Check for auction access
                const { data: access, error: accessError } = await supabase
                    .from('auction_access')
                    .select('id')
                    .eq('user_id', user.id)
                    .eq('auction_id', auctionId)
                    .maybeSingle(); // Use maybeSingle to not error if it's null

                if (access) {
                    userHasAccess = true;
                    noAccessMessage.style.display = 'none';
                } else {
                    userHasAccess = false;
                    noAccessMessage.style.display = 'block';
                }
            }

            // Get auction details
            const { data: auction, error } = await supabase.from('auctions').select('*').eq('id', auctionId).single();
            if (error) { document.body.innerHTML = '<h1>Error loading auction.</h1>'; return; }
            updateAuctionDetails(auction); // This will now correctly set button state based on access

            // Get bid history
            fetchAndRenderBidHistory();
        };
        
        // --- REAL-TIME SUBSCRIPTIONS ---
        const auctionChannel = supabase.channel(`auction-${auctionId}`);
        auctionChannel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'auctions', filter: `id=eq.${auctionId}` }, payload => {
            console.log('Auction updated via real-time!', payload.new);
            updateAuctionDetails(payload.new);
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bids', filter: `auction_id=eq.${auctionId}` }, payload => {
            console.log('New bid received! Refreshing history.');
            // When a new bid comes in, simply re-run the function to fetch all bids with names
            fetchAndRenderBidHistory();
        })
        .subscribe();

        // --- Event Listeners ---
        bidForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            placeBidBtn.disabled = true; // Disable immediately

            const bidAmount = parseFloat(bidAmountInput.value);
            const note = bidNoteInput.value;

            try {
                // Call the new database function
                const { error } = await supabase.rpc('place_bid', {
                    auction_id_to_bid: auctionId,
                    bid_amount: bidAmount,
                    bid_note: note
                });

                if (error) {
                    // The database function will raise an exception for invalid bids
                    alert('Bid failed: ' + error.message);
                    placeBidBtn.disabled = false; // Re-enable on error
                } else {
                    // Bid was successful! The real-time subscription will handle all UI updates.
                    console.log('Bid placed successfully!');
                    bidNoteInput.value = ''; // Clear the note input
                }
            } catch (err) {
                console.error("Error calling place_bid function:", err);
                alert("An unexpected error occurred.");
                placeBidBtn.disabled = false; // Re-enable on error
            }
        });

        fetchInitialData();
    }
}
