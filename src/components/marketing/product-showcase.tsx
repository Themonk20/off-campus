export function ProductShowcase() {
  return (
    <section id="product-showcase" className="py-section-sm lg:py-section-lg border-t border-outline">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex justify-between gap-gutter-lg flex-col items-start md:flex-row md:items-end">
          <div className="flex flex-col gap-gutter-xs max-w-2xl">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
              <span className="text-label-sm text-on-surface-muted">Product preview · Fictional sample data</span>
            </div>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">A calm workspace built for intentional outreach.</h2>
          </div>
          <p className="text-body-sm text-on-surface-muted max-w-sm text-pretty">Spreadsheet precision meets thoughtful AI preparation. Filter by team, verify emails on demand, and shortlist who you want to write to.</p>
        </div>
        <div className="bg-surface-card border border-outline rounded-lg overflow-hidden shadow-sm grid grid-cols-12">
          <aside className="col-span-2 bg-surface border-r border-outline p-gutter-md flex-col justify-between gap-gutter-lg hidden xl:flex">
            <div className="flex flex-col gap-gutter-lg">
              <div className="px-2 pt-1 font-display text-headline-sm text-on-surface">
                <span>off campus</span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-tertiary ml-0.5 align-baseline" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-label-md text-on-surface-muted">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">home</span>
                  <span>Overview</span>
                </span>
                <span className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-label-md bg-surface-lilac-tint text-on-secondary font-medium">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person_search</span>
                  <span>Discover</span>
                </span>
                <span className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-label-md text-on-surface-muted">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">table_rows</span>
                  <span>Contacts</span>
                </span>
                <span className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-label-md text-on-surface-muted">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">description</span>
                  <span>Resumes</span>
                </span>
                <span className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-label-md text-on-surface-muted">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">edit_note</span>
                  <span>Studio</span>
                </span>
                <span className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-label-md text-on-surface-muted">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">send</span>
                  <span>Outreach</span>
                </span>
              </div>
            </div>
            <div className="pt-gutter-md border-t border-outline flex items-center gap-2.5 px-2">
              <div className="w-7 h-7 rounded-full bg-secondary text-on-secondary flex items-center justify-center text-label-sm">AR</div>
              <div className="flex flex-col">
                <span className="text-label-sm text-on-surface">Alex Rivera</span>
                <span className="text-ui-caption text-on-surface-subtle">Class of 2026</span>
              </div>
            </div>
          </aside>
          <div className="col-span-12 xl:col-span-10 min-w-0 flex flex-col">
            <div className="p-gutter-lg border-b border-outline flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-md flex-wrap">
                <div className="flex items-center gap-gutter-sm">
                  <h3 className="font-headline text-headline-sm text-on-surface">Company discovery</h3>
                  <span className="rounded-full bg-surface-subtle text-on-surface-muted px-2.5 py-0.5 text-label-sm tabular-nums">34 results</span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <span className="text-label-sm text-on-surface-muted tabular-nums">2 selected</span>
                  <span className="inline-flex items-center justify-center gap-gutter-sm rounded-[8px] bg-primary text-on-primary px-gutter-md py-2 transition-colors duration-state-change">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">mail</span>
                    <span className="text-label-md">Prepare outreach</span>
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-gutter-sm">
                <div className="sm:col-span-5 flex items-center gap-2 bg-surface border border-outline rounded-[8px] px-3 py-2 col-span-2">
                  <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">apartment</span>
                  <span className="text-ui-table text-on-surface">Linear (linear.app)</span>
                </div>
                <div className="sm:col-span-2 flex items-center justify-between bg-surface-card border border-outline rounded-[8px] px-3 py-2">
                  <span className="text-ui-table text-on-surface">Product &amp; Design</span>
                  <span className="material-symbols-outlined text-[16px] text-on-surface-muted" aria-hidden="true">expand_more</span>
                </div>
                <div className="sm:col-span-3 flex items-center justify-between bg-surface-card border border-outline rounded-[8px] px-3 py-2">
                  <span className="text-ui-table text-on-surface">San Francisco / Remote</span>
                  <span className="material-symbols-outlined text-[16px] text-on-surface-muted" aria-hidden="true">expand_more</span>
                </div>
                <div className="sm:col-span-2 flex items-center justify-between bg-surface-card border border-outline rounded-[8px] px-3 py-2">
                  <span className="text-ui-table text-on-surface">All seniority</span>
                  <span className="material-symbols-outlined text-[16px] text-on-surface-muted" aria-hidden="true">expand_more</span>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto overflow-x-auto" tabIndex={0} role="region" aria-label="Sample company discovery table">
              <table className="w-full text-left border-collapse min-w-[690px]">
                <thead>
                  <tr className="border-b border-outline bg-surface-subtle">
                    <th scope="col" className="w-10 px-gutter-md py-3">
                      <span className="preview-checkbox" role="img" aria-label="all discovered employees unselected" />
                    </th>
                    <th scope="col" className="px-gutter-md py-3 text-on-surface-muted">
                      <span className="text-label-sm">Name &amp; designation</span>
                    </th>
                    <th scope="col" className="px-gutter-md py-3 text-on-surface-muted">
                      <span className="text-label-sm">Department</span>
                    </th>
                    <th scope="col" className="px-gutter-md py-3 text-on-surface-muted">
                      <span className="text-label-sm">Location</span>
                    </th>
                    <th scope="col" className="px-gutter-md py-3 text-on-surface-muted">
                      <span className="text-label-sm">Email &amp; status</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline">
                  <tr aria-selected="true" className="bg-surface-lilac-tint">
                    <td className="px-gutter-md py-3.5">
                      <span className="preview-checkbox is-checked" role="img" aria-label="Elena Rostova selected" />
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex flex-col">
                        <span className="text-label-md text-on-secondary">Elena Rostova</span>
                        <span className="text-ui-caption text-on-secondary">Staff Product Designer</span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-secondary">
                      <span className="text-ui-table">Design</span>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-secondary">
                      <span className="text-ui-table">San Francisco, US</span>
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-ui-table text-on-secondary">elena@linear.app</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-container text-on-success-container px-2 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                          <span className="text-label-sm">Verified</span>
                        </span>
                      </div>
                    </td>
                  </tr>
                  <tr aria-selected="true" className="bg-surface-lilac-tint">
                    <td className="px-gutter-md py-3.5">
                      <span className="preview-checkbox is-checked" role="img" aria-label="Marcus Chen selected" />
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex flex-col">
                        <span className="text-label-md text-on-secondary">Marcus Chen</span>
                        <span className="text-ui-caption text-on-secondary">Product Manager, Core</span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-secondary">
                      <span className="text-ui-table">Product</span>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-secondary">
                      <span className="text-ui-table">New York, US</span>
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-ui-table text-on-secondary">marcus@linear.app</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-container text-on-success-container px-2 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                          <span className="text-label-sm">Verified</span>
                        </span>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-surface">
                    <td className="px-gutter-md py-3.5">
                      <span className="preview-checkbox" role="img" aria-label="Priya Nair unselected" />
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex flex-col">
                        <span className="text-ui-table font-medium text-on-surface">Priya Nair</span>
                        <span className="text-ui-caption text-on-surface-muted">Design Engineer</span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-surface-muted">
                      <span className="text-ui-table">Engineering</span>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-surface-muted">
                      <span className="text-ui-table">Remote, EU</span>
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-ui-table text-on-surface-muted">Available on lookup</span>
                        <span className="inline-flex items-center rounded-full bg-surface-subtle text-on-surface-muted px-2 py-0.5 text-label-sm">Not searched</span>
                      </div>
                    </td>
                  </tr>
                  <tr className="hover:bg-surface">
                    <td className="px-gutter-md py-3.5">
                      <span className="preview-checkbox" role="img" aria-label="Jonas Lindqvist unselected" />
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex flex-col">
                        <span className="text-ui-table font-medium text-on-surface">Jonas Lindqvist</span>
                        <span className="text-ui-caption text-on-surface-muted">Head of Product Operations</span>
                      </div>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-surface-muted">
                      <span className="text-ui-table">Operations</span>
                    </td>
                    <td className="px-gutter-md py-3.5 text-on-surface-muted">
                      <span className="text-ui-table">Stockholm, SE</span>
                    </td>
                    <td className="px-gutter-md py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-ui-table text-on-surface">jonas@linear.app</span>
                        <span className="inline-flex items-center rounded-full bg-surface-tangerine-tint text-on-warning-container px-2 py-0.5 text-label-sm">Found</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
