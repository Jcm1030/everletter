export default function TemplatesLoading() {
  return (
    <div
      className="surface-ivory mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      aria-busy="true"
      aria-label="Loading templates gallery"
    >
      <div className="max-w-2xl space-y-3">
        <div className="h-3 w-36 animate-pulse rounded-full bg-[#ede1d2]" />
        <div className="h-10 w-80 max-w-full animate-pulse rounded-2xl bg-[#ede1d2]" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-full bg-[#f6efe6]" />
      </div>

      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="h-11 w-full animate-pulse rounded-xl bg-[#f6efe6] lg:max-w-md" />
        <div className="flex gap-2">
          <div className="h-11 w-28 animate-pulse rounded-full bg-[#f6efe6]" />
          <div className="h-11 w-40 animate-pulse rounded-full bg-[#f6efe6]" />
        </div>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="el-card flex h-72 animate-pulse flex-col justify-between p-5"
          >
            <div className="h-32 rounded-2xl bg-[#f6efe6]" />
            <div className="space-y-2">
              <div className="h-4 w-24 rounded-full bg-[#ede1d2]" />
              <div className="h-6 w-48 rounded-lg bg-[#ede1d2]" />
            </div>
            <div className="h-8 w-full rounded-full bg-[#f6efe6]" />
          </div>
        ))}
      </div>
    </div>
  );
}
