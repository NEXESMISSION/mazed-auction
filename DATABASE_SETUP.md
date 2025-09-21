# Database Setup Instructions

To automate user profile creation when a new user signs up, you need to set up a database trigger in Supabase. Follow these steps:

## Setting Up the Database Trigger

1. Log in to your Supabase dashboard
2. Go to "SQL Editor" (on the left sidebar)
3. Create a new query
4. Copy and paste the SQL code from the `database_setup.sql` file 
5. Run the SQL script

## What the Trigger Does

This setup creates:

1. A PostgreSQL function called `handle_new_user()` that:
   - Gets triggered when a new user is created in the auth system
   - Extracts user metadata (full name, phone, age) from the auth user
   - Creates a corresponding row in the public `users` table

2. A trigger that runs this function automatically whenever a new user signs up

## Why This Is Better

- **Security**: The profile creation happens on the database side, not in client-side JavaScript
- **Reliability**: Even if the user closes their browser right after signup, their profile will still be created
- **Simplicity**: The client code is much simpler and has fewer potential points of failure
- **Performance**: Fewer network requests needed during signup

## Manual Setup in Supabase SQL Editor

If you prefer to manually enter the SQL commands, here are the two scripts:

```sql
-- Step 1: Create the function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, full_name, phone, age, virtual_funds)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    (NEW.raw_user_meta_data->>'age')::int,
    0
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```
