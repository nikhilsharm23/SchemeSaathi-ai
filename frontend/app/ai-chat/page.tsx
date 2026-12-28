import AiChat from "../../components/AiChat";

export default function AiChatPage() {
  return (
    <>
      <div className="page-heading">
        <span className="section-kicker">AI</span>
        <h1>AI सहायक · AI Assistant</h1>
        <p>
          सामान्य सवाल और समस्याओं के हल के लिए। सरकारी योजना की final जानकारी
          के लिए आधिकारिक पोर्टल देखें।
        </p>
      </div>
      <AiChat />
    </>
  );
}
