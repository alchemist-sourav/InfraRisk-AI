def stress_test(
    revenue,
    operating_cost,
    debt_service
):
    if debt_service == 0:
        return 0.0

    stressed_revenue = revenue * 0.8

    cfads = stressed_revenue - operating_cost

    return round(
        cfads / debt_service,
        2
    )