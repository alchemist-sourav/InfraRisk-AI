def calculate_dscr(
    revenue,
    operating_cost,
    debt_service
):
    if debt_service == 0:
        return 0.0

    cfads = revenue - operating_cost

    return round(
        cfads / debt_service,
        2
    )