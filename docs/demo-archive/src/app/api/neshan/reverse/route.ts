import { NextRequest, NextResponse } from "next/server";

const NESHAN_REVERSE_ENDPOINT = "https://api.neshan.org/v5/reverse";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  const lat = Number(latParam);
  const lng = Number(lngParam);

  if (
    !latParam ||
    !lngParam ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "مختصات جغرافیایی نامعتبر است." },
      { status: 400 },
    );
  }

  const apiKey = process.env.NESHAN_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "کلید سرویس نشان در سرور تنظیم نشده است." },
      { status: 500 },
    );
  }

  try {
    const response = await fetch(
      `${NESHAN_REVERSE_ENDPOINT}?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      {
        headers: {
          "Api-Key": apiKey,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "خطا در دریافت نشانی از سرویس نشان." },
        { status: response.status },
      );
    }

    const data = (await response.json()) as {
      status?: string;
      formatted_address?: string;
      city?: string;
      state?: string;
      neighbourhood?: string;
      route_name?: string;
      municipality_zone?: string;
    };

    const cityName = data.city?.trim() || data.state?.trim() || "تهران";
    const neighbourhood = data.neighbourhood?.trim() || "";
    const citySummary =
      neighbourhood && neighbourhood !== cityName
        ? `${cityName}، ${neighbourhood}`
        : cityName;

    return NextResponse.json({
      formattedAddress:
        data.formatted_address?.trim() ||
        [cityName, neighbourhood, data.route_name].filter(Boolean).join("، "),
      city: citySummary,
      rawCity: cityName,
      neighbourhood,
      state: data.state?.trim() || "",
      routeName: data.route_name?.trim() || "",
      lat,
      lng,
    });
  } catch {
    return NextResponse.json(
      { error: "ارتباط با سرویس تبدیل مختصات نشان برقرار نشد." },
      { status: 502 },
    );
  }
}
