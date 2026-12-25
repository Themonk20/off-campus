export function FeatureChapters() {
  return (
    <section id="features" className="py-section-sm lg:py-section-lg border-t border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-xl flex flex-col gap-section-sm lg:gap-section-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <span className="text-label-md text-on-secondary">Company &amp; employee discovery</span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">Find the right people.</h2>
            <p className="text-body-md text-on-surface-muted text-pretty">Start with a company name or LinkedIn company URL. Filter by department, location, and seniority to surface the exact hiring managers, teammates, or alumni you want to learn from.</p>
          </div>
          <div className="lg:col-span-7 bg-surface-card border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary text-on-primary px-3 py-1 text-label-sm">Stripe</span>
              <span className="rounded-full bg-surface-lilac-tint text-on-secondary px-3 py-1 text-label-sm">Department: Analytics</span>
              <span className="rounded-full bg-surface-subtle text-on-surface-muted px-3 py-1 text-label-sm">Location: Dublin</span>
              <span className="rounded-full bg-surface-subtle text-on-surface-muted px-3 py-1 text-label-sm">Seniority: Manager+</span>
            </div>
            <div className="divide-y divide-outline border border-outline rounded-[8px]">
              <div className="px-gutter-md py-3 flex items-center justify-between">
                <div>
                  <p className="text-ui-table font-medium text-on-surface">Niamh Gallagher</p>
                  <p className="text-ui-caption text-on-surface-muted">Analytics Engineering Lead · Dublin</p>
                </div>
                <span className="rounded-full bg-success-container text-on-success-container px-2.5 py-0.5 text-label-sm">Verified</span>
              </div>
              <div className="px-gutter-md py-3 flex items-center justify-between">
                <div>
                  <p className="text-ui-table font-medium text-on-surface">Tomasz Kowalski</p>
                  <p className="text-ui-caption text-on-surface-muted">Staff Data Scientist · Dublin</p>
                </div>
                <span className="rounded-full bg-surface-subtle text-on-surface-muted px-2.5 py-0.5 text-label-sm">Save to shortlist</span>
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 bg-surface-card border border-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md order-2 lg:order-none overflow-x-auto" tabIndex={0} role="region" aria-label="Sample contact import table">
            <div className="flex items-center justify-between border-b border-outline pb-gutter-sm">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-secondary-accent" aria-hidden="true">upload_file</span>
                <span className="text-label-md text-on-surface">alumni_directory_2026.pdf</span>
              </div>
              <span className="text-ui-caption text-on-surface-muted tabular-nums">18 rows extracted · 0 credits used</span>
            </div>
            <table className="w-full text-left border-collapse min-w-[370px]">
              <thead>
                <tr className="border-b border-outline text-on-surface-muted">
                  <th scope="col" className="py-2 text-label-sm">Source</th>
                  <th scope="col" className="py-2 text-label-sm">Name</th>
                  <th scope="col" className="py-2 text-label-sm">Email</th>
                  <th scope="col" className="py-2 text-label-sm">Review state</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                <tr>
                  <td className="py-2.5 text-ui-caption text-on-surface-subtle tabular-nums">Page 2</td>
                  <td className="py-2.5 text-ui-table text-on-surface">Claire Vance</td>
                  <td className="py-2.5 text-ui-table text-on-surface-muted">claire@vercel.com</td>
                  <td className="py-2.5">
                    <span className="rounded-full bg-success-container text-on-success-container px-2 py-0.5 text-label-sm">Ready</span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-ui-caption text-on-surface-subtle tabular-nums">Page 3</td>
                  <td className="py-2.5 text-ui-table text-on-surface-muted">Unknown</td>
                  <td className="py-2.5 text-ui-table text-on-surface-muted">hiring@raycast.com</td>
                  <td className="py-2.5">
                    <span className="rounded-full bg-warning-container text-on-warning-container px-2 py-0.5 text-label-sm">Review name</span>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-ui-caption text-on-surface-subtle tabular-nums">Row 14</td>
                  <td className="py-2.5 text-ui-table text-on-surface">Claire Vance</td>
                  <td className="py-2.5 text-ui-table text-on-surface-muted">claire@vercel.com</td>
                  <td className="py-2.5">
                    <span className="rounded-full bg-surface-subtle text-on-surface-muted px-2 py-0.5 text-label-sm">Duplicate</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="lg:col-span-5 flex flex-col gap-gutter-md order-1 lg:order-none">
            <span className="text-label-md text-on-secondary">CSV &amp; PDF contact intake</span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">Bring your own contacts.</h2>
            <p className="text-body-md text-on-surface-muted text-pretty">Already have a spreadsheet from a career fair or a PDF alumni list? Upload it directly. Off Campus extracts names and emails, flags duplicates or uncertain pairs for your review, and organises everything in one workspace.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <span className="text-label-md text-on-secondary">Multi-resume library &amp; matching</span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">One person. The right resume.</h2>
            <p className="text-body-md text-on-surface-muted text-pretty">Exploring both Product and Analytics roles? Store separate tailored PDFs and let AI recommend the strongest match for each recipient’s background — with full override control before anything is attached.</p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <div className="bg-surface-lilac-tint border border-secondary-accent rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="inline-flex w-fit rounded-full bg-surface-card text-on-secondary px-2 py-0.5 text-label-sm">Recommended</span>
                <p className="text-label-lg text-on-secondary pt-2">Product_Resume_v3.pdf</p>
              </div>
              <p className="text-ui-caption text-on-secondary">Matches Elena Rostova (Staff Product Designer)</p>
            </div>
            <div className="bg-surface-card border border-outline rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="inline-flex w-fit rounded-full bg-surface-subtle text-on-surface-muted px-2 py-0.5 text-label-sm">Analytics</span>
                <p className="text-label-lg text-on-surface pt-2">Analytics_2026.pdf</p>
              </div>
              <p className="text-ui-caption text-on-surface-muted">SQL, Python &amp; experimentation projects</p>
            </div>
            <div className="bg-surface-card border border-outline rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <span className="inline-flex w-fit rounded-full bg-surface-subtle text-on-surface-muted px-2 py-0.5 text-label-sm">Strategy</span>
                <p className="text-label-lg text-on-surface pt-2">Strategy_Ops.pdf</p>
              </div>
              <p className="text-ui-caption text-on-surface-muted">Market sizing &amp; GTM case work</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 bg-surface-card border border-outline rounded-lg overflow-hidden order-2 lg:order-none">
            <div className="px-gutter-lg py-3 border-b border-outline bg-surface flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-label-sm text-on-surface-muted">To:</span>
                <span className="text-label-md text-on-surface">Elena Rostova (elena@linear.app)</span>
              </div>
              <span className="text-ui-caption text-on-surface-subtle">From: alex.rivera@gmail.com</span>
            </div>
            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="border-b border-outline pb-2">
                <span className="text-label-sm text-on-surface-muted">Subject:</span>
                <span className="text-label-lg text-on-surface">Quick question on Linear’s design systems work</span>
              </div>
              <p className="text-body-sm text-on-surface-muted text-pretty leading-relaxed">Hi Elena — I’m a final-year HCI student wrapping up a design engineering project on keyboard-first workflows. I’ve been following how Linear approaches density without clutter, and would love to ask two brief questions about how your team collaborates with engineering.</p>
              <div className="flex items-center justify-between pt-gutter-sm border-t border-outline">
                <div className="flex items-center gap-2 text-ui-caption text-on-surface-muted">
                  <span className="material-symbols-outlined text-[16px] text-secondary-accent" aria-hidden="true">attach_file</span>
                  <span>Product_Resume_v3.pdf</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-surface-tangerine-tint text-on-warning-container px-2.5 py-1 text-label-sm">Draft awaiting approval</span>
                  <span className="rounded-full bg-primary text-on-primary px-3.5 py-1.5 text-label-sm">Send via Gmail</span>
                </div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col gap-gutter-md order-1 lg:order-none">
            <span className="text-label-md text-on-secondary">Email studio &amp; Gmail approval</span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">Make every message personal.</h2>
            <p className="text-body-md text-on-surface-muted text-pretty">Draft individual notes grounded in your real background and the recipient’s role. Edit freely, confirm the exact attachment, and send directly from your own Gmail — nothing ever goes out without your approval.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-5 flex flex-col gap-gutter-md">
            <span className="text-label-md text-on-secondary">Outreach tracker</span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">Stay on top of every conversation.</h2>
            <p className="text-body-md text-on-surface-muted text-pretty">Keep a clear record of who you’ve written to, which resume you sent, and where each thread stands — from Sent to Replied, Referred, and Interview.</p>
          </div>
          <div className="lg:col-span-7 bg-surface-card border border-outline rounded-lg divide-y divide-outline">
            <div className="px-gutter-lg py-3.5 flex items-center justify-between">
              <div>
                <p className="text-label-lg text-on-surface">Elena Rostova · Linear</p>
                <p className="text-ui-caption text-on-surface-muted">Sent 18 Dec · Product_Resume_v3.pdf</p>
              </div>
              <span className="rounded-full bg-surface-lilac-tint text-on-secondary px-3 py-1 text-label-sm">Interview</span>
            </div>
            <div className="px-gutter-lg py-3.5 flex items-center justify-between">
              <div>
                <p className="text-label-lg text-on-surface">Daniel Park · Linear</p>
                <p className="text-ui-caption text-on-surface-muted">Sent 15 Dec · Product_Resume_v3.pdf</p>
              </div>
              <span className="rounded-full bg-surface-tangerine-tint text-on-warning-container px-3 py-1 text-label-sm">Referred</span>
            </div>
            <div className="px-gutter-lg py-3.5 flex items-center justify-between">
              <div>
                <p className="text-label-lg text-on-surface">Niamh Gallagher · Stripe</p>
                <p className="text-ui-caption text-on-surface-muted">Sent 14 Dec · Analytics_2026.pdf</p>
              </div>
              <span className="rounded-full bg-success-container text-on-success-container px-3 py-1 text-label-sm">Replied</span>
            </div>
            <div className="px-gutter-lg py-3.5 flex items-center justify-between">
              <div>
                <p className="text-label-lg text-on-surface">Claire Vance · Vercel</p>
                <p className="text-ui-caption text-on-surface-muted">Sent 22 Dec · Product_Resume_v3.pdf</p>
              </div>
              <span className="rounded-full bg-surface-subtle text-on-surface-muted px-3 py-1 text-label-sm">Sent</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
