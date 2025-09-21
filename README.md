# Auction App - Phase 1

This is the first phase of the Auction App project where we set up user authentication and account creation using Supabase.

## Project Setup Instructions

### 1. Set Up Supabase

1. Go to [Supabase.io](https://supabase.io) and create a new project.
2. Give it a name (like "Auction App") and create a secure database password.
3. Once your project is created, you'll need to get your API keys:
   - In the Supabase dashboard, go to "Project Settings" (the gear icon) -> "API".
   - Copy the URL and the anon public key.
4. Configure your Supabase credentials in the `config.js` file:
   - Update `SUPABASE_URL` with your actual Supabase URL
   - Update `SUPABASE_KEY` with your actual anon public key
   - Note: For security, `config.js` is listed in `.gitignore` to avoid exposing credentials if using version control

### 2. Set Up the Database in Supabase

#### 2.1. Create the users Table

1. In the Supabase dashboard, go to the "Table Editor."
2. Click "Create a new table."
3. Name the table `users`.
4. Make sure "Row Level Security (RLS)" is enabled (it should be by default).
5. Add the following columns:
   - `id` (type uuid): This will be the primary key. Make it a foreign key that references auth.users.id.
   - `full_name` (type text)
   - `phone` (type text)
   - `age` (type int8)
   - `virtual_funds` (type numeric, set default value to 0)
   - `created_at` (type timestamptz, set default value to now())

#### 2.2. Set Up the Database Trigger

1. Go to the "SQL Editor" in your Supabase dashboard.
2. Create a new query.
3. Copy and paste the SQL code from the `database_setup.sql` file.
4. Run the SQL script.
5. This sets up an automatic trigger that creates user profiles when new users sign up.
6. For more details, see `DATABASE_SETUP.md`.

### 3. Add Admin Functionality

1. Run the `add_admin_column.sql` script in your Supabase SQL editor to add the `is_admin` column to your users table.
2. Create a regular user account if you haven't already (using signup.html).
3. To promote a user to admin status:
   - Go to your Supabase Dashboard > Table Editor > users table
   - Find the user you want to make an admin
   - Change their `is_admin` value from `false` to `true`
   - Save the changes
4. Set up admin permissions by running the `admin_policy.sql` script in your Supabase SQL editor.

### 4. Set Up Auction Tables

1. Run the `auction_tables.sql` script in your Supabase SQL editor to create the following tables:
   - `auctions`: Stores auction details (title, image URL, price, etc.)
   - `auction_access`: Controls which users can access which auctions
   - `bids`: Tracks user bids on auctions
2. This script also sets up appropriate security policies to control access to these tables.

### 5. Add User-Friendly IDs

1. Run the `add_unique_id.sql` script in your Supabase SQL editor
2. This adds a sequential, user-friendly `unique_id` field to each user
3. The admin dashboard will now display these IDs for easier user reference

### 6. Test the App

1. Regular User Flow:
   - Open `signup.html` to test user registration
   - Log in using `login.html`
   - You'll be redirected to your profile page

2. Admin Flow:
   - Go to `admin-login.html`
   - Log in with admin credentials (a user whose is_admin=true)
   - Access the dashboard and view all registered users
   - Edit user details by clicking the 'Edit' button
   
3. Auction Management:
   - In the admin dashboard, click the 'Auction Management' tab
   - Create a new auction using the form
   - View existing auctions in the table below
   - Optionally grant specific users access to auctions using their UUIDs

## Project Structure

```
/auction-app/
|-- signup.html       (The page for new users to register)
|-- login.html        (The page for existing users to sign in)
|-- index.html        (A "welcome" page for users who are logged in)
|-- profile.html      (User profile page to display personal info)
|-- admin-login.html  (Admin login page for secure access)
|-- dashboard.html    (Admin dashboard to manage users and app data)
|-- style.css         (Basic styling)
|-- app.js            (JavaScript logic for authentication and app functionality)
|-- config.js         (Supabase configuration with API keys)
|-- database_setup.sql (Database trigger setup for user creation)
|-- add_admin_column.sql (SQL to add admin functionality)
|-- admin_policy.sql  (SQL for admin security policies)
|-- auction_tables.sql (SQL to set up auction tables and permissions)
|-- add_unique_id.sql (SQL to add user-friendly IDs to users table)
|-- .gitignore        (Git ignore file to exclude sensitive files)
```

## Features

### User Features
- User registration with email and password
- User login with email and password
- User profile view with personal information
- User logout functionality
- Basic styling for a clean user interface

### Admin Features
- Separate admin login system
- Secure admin dashboard
- User management capabilities
- View all registered users in a table format
- Edit user details (name, phone, age, and virtual funds)
- Update user profiles directly from the dashboard
- Create and manage auctions
- Set auction details including title, description, and pricing
- Control auction start and end times
- Grant specific users access to auctions
