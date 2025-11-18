"use client";

import { Contact, IconFeature } from "@repo/components";
import type { ContactFormData } from "@repo/components";

export default function ContactPage() {
    const handleSubmit = async (data: ContactFormData) => {
        console.log("Form submitted:", data);

        // Here you can:
        // 1. Send data to your API endpoint
        // 2. Show a success toast/notification
        // 3. Reset the form
        // 4. Handle the file upload if present

        // Example API call:
        // const formData = new FormData();
        // formData.append('name', data.name);
        // formData.append('email', data.email);
        // formData.append('phone', data.phone);
        // formData.append('subject', data.subject);
        // formData.append('message', data.message);
        // if (data.attachment) {
        //     formData.append('attachment', data.attachment);
        // }

        // const response = await fetch('/api/contact', {
        //     method: 'POST',
        //     body: formData,
        // });

        // Show success message
        alert("Thank you for your message! We'll get back to you soon.");
    };

    return (
        <div className="min-h-screen bg-white">
            <IconFeature
                title="Contact us"
                emailLabel="E-mail us"
                email="hyer@flyhyer.com"
                locationLabel="Find us"
                locationTitle="Eindhoven (HQ)"
                locationSubtitle="Succeed Offices"
                locationAddress="Stadhuisplein 10 — 5611 EM — Eindhoven
The Netherlands"
                infoLabel="Info"
                chamberOfCommerce="Dutch Chamber of Commerce: 80195520"
                vat="VAT: NL861584594B01"
                officeImage="/home/rotter-kollegen-home.webp"
                officeImageAlt="Office"
            />
            <Contact
                title="Message us"
                description="Fill in the information required in the form and we will get back to you within one hour."
                privacyNotice="Your information will be kept private and confidential and will be used by Hyer® only. Fields marked * must be completed before submitting. All details provided by you will be held by Hyer® and used in accordance with our Privacy Policy."
                onSubmit={handleSubmit}
            />
        </div>
    );
}
