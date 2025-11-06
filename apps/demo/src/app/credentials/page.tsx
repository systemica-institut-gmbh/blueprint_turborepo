"use client";

import { Credentials } from "@repo/components";

export default function CredentialsPage() {
    return (
        <div className="min-h-screen bg-black">
            <Credentials
                heading="Unzufriedene Eigentümer wechseln."
                subheading="Bei Buena bleiben sie."
                testimonials={[
                    {
                        image: "/person/customer.jpg",
                        quote: "Bei der alten Verwaltung ging ständig was unter. Buena hat das ganz anders im Griff.",
                        name: "Sebastian Koch",
                        role: "Eigentümer, Landshut",
                        imageAlt: "Sebastian Koch testimonial"
                    },
                    {
                        image: "/person/customer.jpg",
                        quote: "Ich hätte nicht gedacht, dass eine Verwaltung so unkompliziert funktionieren kann. Mit Buena läuft alles digital – und wenn mal was ist, bekommt man schnell Antwort.",
                        name: "Claudia Berger",
                        role: "Eigentümerin, Berlin",
                        imageAlt: "Claudia Berger testimonial"
                    },
                    {
                        image: "/person/customer.jpg",
                        quote: "Klare Kommunikation, keine versteckten Kosten. So muss Hausverwaltung heute sein.",
                        name: "Jan Müller",
                        role: "Eigentümer, Lüneburg",
                        imageAlt: "Jan Müller testimonial"
                    },
                    {
                        image: "/person/customer.jpg",
                        quote: "Die digitale Verwaltung macht alles so viel einfacher. Endlich habe ich alle Dokumente an einem Ort.",
                        name: "Anna Schmidt",
                        role: "Eigentümerin, München",
                        imageAlt: "Anna Schmidt testimonial"
                    },
                    {
                        image: "/person/customer.jpg",
                        quote: "Professionell, transparent und immer erreichbar. Besser geht es nicht.",
                        name: "Thomas Weber",
                        role: "Eigentümer, Hamburg",
                        imageAlt: "Thomas Weber testimonial"
                    },
                    {
                        image: "/person/customer.jpg",
                        quote: "Nach Jahren mit der alten Verwaltung endlich eine moderne Lösung. Bin sehr zufrieden.",
                        name: "Maria Hoffmann",
                        role: "Eigentümerin, Frankfurt",
                        imageAlt: "Maria Hoffmann testimonial"
                    }
                ]}
            />
        </div>
    );
}
