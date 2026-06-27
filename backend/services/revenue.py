def forecast_revenue(
    traffic_forecast,
    toll_rate=5
):

    revenue = []

    for row in traffic_forecast:

        revenue.append({
            "date": row["ds"],
            "traffic": row["yhat"],
            "revenue": row["yhat"] * toll_rate
        })

    return revenue