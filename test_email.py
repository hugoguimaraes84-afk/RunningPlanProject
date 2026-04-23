import smtplib
import os
from dotenv import load_dotenv

load_dotenv()

EMAIL_USER = os.getenv('EMAIL_USER').strip()
EMAIL_PWD = os.getenv('EMAIL_PWD').strip().replace(' ', '')

print(f"Attempting to connect with: {EMAIL_USER}")
print(f"Password length: {len(EMAIL_PWD)} characters")

try:
    # Try Port 587 with STARTTLS
    print("\n--- Testing Port 587 (STARTTLS) ---")
    server = smtplib.SMTP('smtp.gmail.com', 587)
    server.set_debuglevel(1)  # This will show the full SMTP conversation
    server.starttls()
    server.login(EMAIL_USER, EMAIL_PWD)
    print("Success! Login successful on port 587.")
    server.quit()

except Exception as e:
    print(f"\nFailed on port 587: {e}")
    
    try:
        # Try Port 465 (SSL)
        print("\n--- Testing Port 465 (SSL) ---")
        server = smtplib.SMTP_SSL('smtp.gmail.com', 465)
        server.set_debuglevel(1)
        server.login(EMAIL_USER, EMAIL_PWD)
        print("Success! Login successful on port 465.")
        server.quit()
    except Exception as e2:
        print(f"\nFailed on port 465: {e2}")

print("\n--- Troubleshooting Checklist ---")
print("1. Ensure 2-Step Verification is ENABLED in your Google Account.")
print("2. Ensure you are using an 'App Password' (16 characters), NOT your regular password.")
print("3. Check if your account is a 'Google Workspace' (corporate) account. Some admins block App Passwords.")
print("4. Visit https://accounts.google.com/DisplayUnlockCaptcha while logged in and click 'Continue'.")
