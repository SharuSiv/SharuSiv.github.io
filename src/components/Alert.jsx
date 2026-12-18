const Alert = ({ type, text }) => {
  const ok = type !== 'danger';
  return (
    <div className="fixed top-24 inset-x-0 z-40 flex justify-center px-4" role="alert">
      <div
        className={`flex items-center gap-3 rounded-full border px-4 py-2 text-sm backdrop-blur-md ${
          ok ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100' : 'border-red-400/30 bg-red-500/10 text-red-100'
        }`}
      >
        <span className={`h-2 w-2 rounded-full ${ok ? 'bg-emerald-400' : 'bg-red-400'}`} />
        {text}
      </div>
    </div>
  );
};

export default Alert;
