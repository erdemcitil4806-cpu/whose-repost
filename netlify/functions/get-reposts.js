exports.handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  const rawUsername = (event.queryStringParameters?.username || "").trim().replace(/^@/, "");
  const count = Math.min(Number(event.queryStringParameters?.count) || 10, 20);

  if (!rawUsername) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Kullanıcı adı gerekli." })
    };
  }

  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "RAPIDAPI_KEY ortam değişkeni tanımlı değil." })
    };
  }

  try {
    const url = `https://tiktok-scraper7.p.rapidapi.com/user/reposts?unique_id=${encodeURIComponent(rawUsername)}&count=${count}&cursor=0`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "x-rapidapi-host": "tiktok-scraper7.p.rapidapi.com",
        "x-rapidapi-key": apiKey
      }
    });

    const data = await res.json();
    const videos = data?.data?.videos || data?.data?.items || data?.data || [];

    if (!Array.isArray(videos) || videos.length === 0) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ username: rawUsername, videos: [], message: "Repost bulunamadı veya hesap gizli." })
      };
    }

    const cleaned = videos
      .map((v) => ({
        id: v.video_id || v.id || String(Math.random()),
        title: (v.title || v.desc || "").slice(0, 100),
        playUrl: v.play || v.wmplay || v.hdplay || "",
        cover: v.cover || v.origin_cover || ""
      }))
      .filter((v) => v.playUrl);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ username: rawUsername, videos: cleaned })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "API hatası: " + err.message })
    };
  }
};