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

  const apiHeaders = {
    "x-rapidapi-host": "tiktok-scraper7.p.rapidapi.com",
    "x-rapidapi-key": apiKey
  };

  try {
    // 1. Önce username -> user_id çevrimi yap
    const infoUrl = `https://tiktok-scraper7.p.rapidapi.com/user/info?unique_id=${encodeURIComponent(rawUsername)}`;
    const infoRes = await fetch(infoUrl, { method: "GET", headers: apiHeaders });
    const infoData = await infoRes.json();

    const userId = infoData?.data?.user?.id || infoData?.data?.id || "";
    if (!userId) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          username: rawUsername,
          videos: [],
          message: "Kullanıcı bulunamadı veya user_id alınamadı.",
          debug: infoData
        })
      };
    }

    // 2. Alınan user_id ile repostları çek
    const repostUrl = `https://tiktok-scraper7.p.rapidapi.com/user/reposts?user_id=${encodeURIComponent(userId)}&count=${count}&cursor=0`;
    const res = await fetch(repostUrl, { method: "GET", headers: apiHeaders });
    const data = await res.json();

    const videos = data?.data?.videos || data?.data?.items || data?.data || [];

    if (!Array.isArray(videos) || videos.length === 0) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          username: rawUsername,
          userId,
          videos: [],
          message: "Repost bulunamadı veya hesap gizli."
        })
      };
    }

    const cleaned = videos
      .map((v) => ({
        id: v.video_id || v.id || String(Math.random()),
        title: (v.title || v.desc || "").slice(0, 100),
        playUrl: v.play || v.hdplay || v.wmplay || "",
        cover: v.cover || v.origin_cover || ""
      }))
      .filter((v) => v.playUrl);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ username: rawUsername, userId, videos: cleaned })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "API hatası: " + err.message })
    };
  }
};
