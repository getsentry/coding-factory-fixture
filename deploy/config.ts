// A commit identifies both the immutable image and the Durable Object serving it.
export function deployment(image: string) {
  const release = /^registry\.cloudflare\.com\/[a-f0-9]{32}\/coding-factory-books-prod-books:([a-f0-9]{40})$/.exec(image)?.[1];
  if (!release) throw new Error("Expected the fixture image tagged with the full commit SHA");
  return {
    name: "coding-factory-books-prod",
    main: "worker.ts",
    compatibility_date: "2026-11-01",
    workers_dev: true,
    preview_urls: false,
    vars: { RELEASE: release },
    containers: [{
      class_name: "Books",
      image,
      instance_type: "lite",
      // The previous release can still own its slot when the first new request arrives.
      max_instances: 2,
      rollout_step_percentage: 100,
    }],
    durable_objects: { bindings: [{ name: "BOOKS", class_name: "Books" }] },
    migrations: [{ tag: "v1", new_sqlite_classes: ["Books"] }],
  };
}

if (import.meta.main) console.log(JSON.stringify(deployment(process.argv[2] ?? ""), null, 2));
