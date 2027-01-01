import { Link } from "react-router-dom";

const reportItems = [
	{
		name: "Wi-Fi",
		description: "Weak signal, dead zones, or a lost campus connection.",
		image: "/images/wifi.jpg",
	},
	{
		name: "Air conditioner",
		description: "Cooling, airflow, or control problems in campus spaces.",
		image: "/images/air-conditioner.svg",
	},
	{
		name: "Projector",
		description: "Projectors or classroom display equipment that will not work.",
		image: "/images/projector.jpg",
	},
	{
		name: "Lights",
		description: "Flickering, dim, or broken lights in shared spaces.",
		image: "/images/lights.jpg",
	},
	{
		name: "Water",
		description: "Leaking taps, plumbing issues, or blocked drains.",
		image: "/images/water.jpg",
	},
	{
		name: "Classroom furniture",
		description: "Damaged desks, chairs, and other classroom furniture.",
		image: "/images/furniture.jpg",
	},
];

function Photo({ src, alt, className = "" }) {
	if (!src) {
		return <div className={`bg-[#EDF4FF] ${className}`} role="img" aria-label="Photo unavailable" />;
	}

	return (
		<>
			<img
				className={className}
				src={src}
				alt={alt}
				onError={(event) => {
					event.currentTarget.style.display = "none";
					event.currentTarget.nextElementSibling?.removeAttribute("hidden");
				}}
			/>
			<div hidden className={`bg-[#EDF4FF] ${className}`} role="img" aria-label="Photo unavailable" />
		</>
	);
}

export default function Landing() {
	return (
		<div className="min-h-screen bg-white text-[#192A42]">
			<header className="border-b border-slate-200 bg-white">
				<div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
					<Link to="/" className="flex items-center gap-3 no-underline" aria-label="UniFix home">
						<span className="grid h-10 w-10 place-items-center rounded-lg bg-[#3168DD]">
							<img src="/icons/wrench.svg" alt="" className="h-5 w-5" />
						</span>
						<span className="text-2xl font-bold text-[#192A42]">UniFix</span>
					</Link>
					<nav aria-label="Main navigation" className="flex items-center gap-4 text-sm font-semibold sm:gap-6">
						<Link to="/login" className="text-[#3168DD] no-underline hover:underline">Login</Link>
						<Link to="/register" className="text-[#3168DD] no-underline hover:underline">Create account</Link>
					</nav>
				</div>
			</header>

			<main>
				<section className="bg-[#1F3556]">
					<div className="mx-auto grid max-w-6xl items-center gap-9 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-20">
						<div>
							<h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-[58px]">
								A better campus starts with a report.
							</h1>
							<p className="mt-6 max-w-lg text-lg leading-8 text-[#D4DEED]">
								Spot something broken? Report campus maintenance issues and follow progress from review to repair.
							</p>
							<div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
								<Link
									to="/login"
									className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#3168DD] px-6 py-3 text-base font-bold text-white no-underline hover:bg-[#2457C9]"
								>
									Sign in to report an issue
								</Link>
								<Link
									to="/register"
									className="inline-flex min-h-12 items-center justify-center rounded-lg border border-[#D4DEED] px-5 py-3 text-sm font-semibold text-white no-underline hover:bg-white/10"
								>
									Register as Student / Staff
								</Link>
								<Link to="/register/admin" className="px-2 py-2 text-sm font-semibold text-[#D4DEED] underline underline-offset-4 hover:text-white">
									Admin registration
								</Link>
							</div>
							<p className="mt-4 text-sm leading-6 text-[#D4DEED]">
								Student and staff accounts use the one-time ID provided by a campus administrator.
							</p>
						</div>

						<div className="relative aspect-[16/11] overflow-hidden rounded-xl bg-[#EDF4FF]">
							<Photo
								src="/images/campus-maintenance.png"
								alt="Illustration of campus buildings and maintenance tools"
								className="h-full w-full object-cover"
							/>
						</div>
					</div>
				</section>

				<section className="bg-[#EDF4FF]">
					<div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
						<h2 className="text-3xl font-bold text-[#192A42] sm:text-[38px]">What you can report</h2>
						<div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
							{reportItems.map((item) => (
								<article key={item.name} className="overflow-hidden rounded-xl border border-[#DFE6EF] bg-white">
									<div className="aspect-[16/10] overflow-hidden bg-[#EDF4FF]">
										<Photo
											src={item.image}
											alt=""
											className="h-full w-full object-cover"
										/>
									</div>
									<div className="px-5 py-5">
										<h3 className="text-lg font-bold text-[#192A42]">{item.name}</h3>
										<p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
									</div>
								</article>
							))}
						</div>
					</div>
				</section>

				<section className="bg-white">
					<div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
						<h2 className="text-3xl font-bold text-[#192A42] sm:text-[38px]">How it works</h2>
						<div className="mt-8 grid gap-5 md:grid-cols-3">
							{[
								["Report", "Submit the problem with the details you know."],
								["Review", "An admin checks, prioritizes, and manages the request."],
								["Fixed", "The status updates until the repair is complete."],
							].map(([title, description], index) => (
								<article key={title} className="rounded-xl border border-slate-200 px-6 py-6">
									<span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3168DD] text-sm font-bold text-white">
										{index + 1}
									</span>
									<h3 className="mt-5 text-xl font-bold text-[#192A42]">{title}</h3>
									<p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
								</article>
							))}
						</div>
					</div>
				</section>
			</main>

			<footer className="border-t border-slate-200 bg-white">
				<div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 text-sm text-slate-600 sm:px-8">
					<span>© UniFix</span>
					<Link to="/terms" className="font-bold text-[#3168DD] no-underline">Terms</Link>
				</div>
			</footer>
		</div>
	);
}
