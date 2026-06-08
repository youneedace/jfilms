async function run() {
  const username = "cinurm";
  try {
    const res = await fetch("https://users.roblox.com/v1/users/search?keyword=" + username);
    const data = await res.json();
    console.log("Search results for cinurm:", JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(err);
  }
}

run();
