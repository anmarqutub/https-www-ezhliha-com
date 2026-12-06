export function AccountAccessMessage({ message }: { message: string }) {
  const phone = "0506036094";
  const parts = message.split(phone);
  return (
    <span className="whitespace-pre-line">
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 && (
            <a href="https://wa.me/966506036094" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4" aria-label="واتساب إزهليها 0506036094">
              <bdi dir="ltr">{phone}</bdi>
            </a>
          )}
          {part}
        </span>
      ))}
    </span>
  );
}