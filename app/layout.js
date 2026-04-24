import "./globals.css";

export const metadata = {
  title: "AI Classroom Assistant",
  description: "Multi-component AI system for personalized classroom learning with RAG, conversational memory, and intelligent agents.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

